// I/O for the design-pattern live runner: the kill switch (Global Config plus
// a Redis budget flag), the per-visitor quota and global concurrency cap
// (Upstash Redis), and the sandboxes themselves (Vercel Sandbox, which
// authenticates with the function's OIDC token). See readme/PATTERN-RUNNER.md.

const crypto = require('crypto');
const { Redis } = require('@upstash/redis');
const globalConfig = require('@vercel/global-config');
const { ipHash } = require('./_log');
const {
  CONCURRENCY_CAP,
  DAILY_RUNS_PER_VISITOR,
  LIVE_SCRIPT,
  REPO_DIR,
  RUN_TIMEOUT_MS,
  SCRIPT_PATH,
  UI_PORT,
  VCPUS,
  deriveKey,
  switchState,
} = require('./_pattern-runner-lib');

const KEY_PREFIX = 'pattern-runner:';
const BUDGET_KEY = `${KEY_PREFIX}budget-exceeded`;
const ACTIVE_KEY = `${KEY_PREFIX}active`;
// A slot outlives its sandbox by this much, so a slot is never freed while
// the sandbox could still be running.
const SLOT_MARGIN_MS = 30 * 1000;

// Counts today's launches for one visitor. Returns the new count.
const QUOTA_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], 172800) end
return count`;

// Takes a concurrency slot unless the cap is reached. The active set holds one
// member per run, scored by when its sandbox is sure to be gone, so a run that
// nobody stops frees its slot on its own. Returns 1 when a slot was taken.
const SLOT_SCRIPT = `
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[4]) then return 0 end
redis.call('ZADD', KEYS[1], ARGV[2], ARGV[3])
return 1`;

let redisClient;
function redis() {
  if (!redisClient) {
    const url = process.env.KV_REST_API_URL;
    const token = process.env.KV_REST_API_TOKEN;
    if (!url || !token) throw new Error('Upstash Redis is not connected (KV_REST_API_URL, KV_REST_API_TOKEN).');
    redisClient = new Redis({ url, token });
  }
  return redisClient;
}

function vercelEnv() {
  return process.env.VERCEL_ENV || 'development';
}

// The kill switch. Fails closed: if Global Config or Redis can't be read, the
// runner is off.
async function readSwitch() {
  let config;
  let budgetExceeded;
  try {
    [config, budgetExceeded] = await Promise.all([globalConfig.get('patternRunner'), redis().get(BUDGET_KEY)]);
  } catch (error) {
    console.error(`pattern-runner: kill switch unreadable: ${error.message}`);
    return { enabled: false, reason: 'config_error' };
  }
  return switchState(config, vercelEnv(), Boolean(budgetExceeded));
}

function visitorHash(request, secret) {
  return ipHash(request, deriveKey(secret, 'ip').toString('hex'));
}

function quotaKey(hash, now) {
  return `${KEY_PREFIX}quota:${new Date(now).toISOString().slice(0, 10)}:${hash}`;
}

// Counts this launch against the visitor's daily quota. Returns
// { allowed, count, refund }, where refund() takes the launch back.
async function takeQuota(hash, now = Date.now()) {
  const key = quotaKey(hash || 'unknown', now);
  const count = Number(await redis().eval(QUOTA_SCRIPT, [key], []));
  return {
    allowed: count <= DAILY_RUNS_PER_VISITOR,
    count,
    refund: () =>
      redis()
        .decr(key)
        .catch(() => {}),
  };
}

async function takeSlot(runId, now = Date.now()) {
  const expires = now + RUN_TIMEOUT_MS + SLOT_MARGIN_MS;
  const taken = await redis().eval(
    SLOT_SCRIPT,
    [ACTIVE_KEY],
    [String(now), String(expires), runId, String(CONCURRENCY_CAP)]
  );
  return Number(taken) === 1;
}

async function releaseSlot(runId) {
  await redis().zrem(ACTIVE_KEY, runId);
}

// The newest sandbox tagged `pattern-base: <language>`. The sample repo's
// workflow tags one after its manifests pass inside it, and keeps the last two.
// Cached briefly per function instance, since Fluid compute reuses instances.
// @vercel/sandbox is loaded with import() because its CommonJS build requires
// ESM-only packages, which the Vercel Node runtime can't require(). Loading it
// lazily also keeps it out of the status endpoint's cold start.
let sandboxModule;
async function sandboxApi() {
  sandboxModule ??= import('@vercel/sandbox').catch((error) => {
    sandboxModule = undefined;
    throw error;
  });
  return (await sandboxModule).Sandbox;
}

const baseCache = new Map();
const BASE_CACHE_MS = 60 * 1000;

async function findBase(language, now = Date.now()) {
  const cached = baseCache.get(language);
  if (cached && cached.until > now) return cached.base;
  const result = await (
    await sandboxApi()
  ).list({
    tags: { 'pattern-base': language },
    sortBy: 'createdAt',
    sortOrder: 'desc',
    limit: 5,
  });
  let base = null;
  for await (const sandbox of result) {
    // A run's fork replaces the base's tags, but never fork a fork.
    if (sandbox.tags?.app === 'pattern-runner' || sandbox.name.startsWith('pattern-run-')) continue;
    base = { name: sandbox.name, commit: sandbox.tags?.commit || null };
    break;
  }
  if (base) baseCache.set(language, { base, until: now + BASE_CACHE_MS });
  return base;
}

function newRunId() {
  return crypto.randomBytes(6).toString('hex');
}

// Forks the base sandbox for one run and starts the run script, detached.
// The fork overrides everything it would otherwise copy from the base that
// matters for cost or safety: it isn't persistent (no snapshot on stop), has
// no network, exposes only the Temporal UI, and stops after RUN_TIMEOUT_MS.
async function startRun({ runId, base, pattern, language, manifest }) {
  const sandbox = await (
    await sandboxApi()
  ).fork({
    sourceSandbox: base.name,
    name: `pattern-run-${runId}`,
    persistent: false,
    networkPolicy: 'deny-all',
    ports: [UI_PORT],
    timeout: RUN_TIMEOUT_MS,
    resources: { vcpus: VCPUS },
    tags: { app: 'pattern-runner', pattern, language, env: vercelEnv() },
  });
  try {
    await sandbox.writeFiles([{ path: SCRIPT_PATH, content: Buffer.from(LIVE_SCRIPT) }]);
    const command = await sandbox.runCommand({
      cmd: 'bash',
      args: [SCRIPT_PATH, manifest],
      cwd: REPO_DIR,
      detached: true,
    });
    return { sandbox, cmdId: command.cmdId, uiUrl: sandbox.domain(UI_PORT) };
  } catch (error) {
    await deleteRun(sandbox.name);
    throw error;
  }
}

// Gets a run's sandbox only while it's running. A stopped run stays stopped:
// a later SDK call must not start a new session for it.
async function runningSandbox(name) {
  try {
    const sandbox = await (await sandboxApi()).get({ name });
    return sandbox.status === 'running' || sandbox.status === 'pending' ? sandbox : null;
  } catch (error) {
    if (error?.response?.status === 404) return null;
    throw error;
  }
}

// Stops and deletes a run's sandbox. Missing sandboxes are fine. Returns the
// session's network transfer when this call stopped it, for the
// sandbox_stopped log. stop() doesn't report CPU time: Vercel adds it to the
// session record a moment later.
async function deleteRun(name) {
  let sandbox;
  try {
    sandbox = await (await sandboxApi()).get({ name });
  } catch (error) {
    if (error?.response?.status === 404) return {};
    throw error;
  }
  let usage = {};
  if (sandbox.status === 'running' || sandbox.status === 'pending') {
    try {
      const stopped = await sandbox.stop();
      usage = {
        egressBytes: stopped?.networkTransfer?.egress,
        ingressBytes: stopped?.networkTransfer?.ingress,
      };
    } catch (error) {
      console.error(`pattern-runner: stop ${name} failed: ${error.message}`);
    }
  }
  await sandbox.delete();
  return usage;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

function sendJson(response, status, body, headers = {}) {
  for (const [key, value] of Object.entries({ ...JSON_HEADERS, ...headers })) response.setHeader(key, value);
  response.status(status).send(body === undefined ? undefined : JSON.stringify(body));
}

// One JSON line per event in the runtime logs.
function logEvent(type, fields) {
  console.log(
    JSON.stringify({ event: 'pattern_runner', type, env: vercelEnv(), ts: new Date().toISOString(), ...fields })
  );
}

module.exports = {
  deleteRun,
  findBase,
  logEvent,
  newRunId,
  readSwitch,
  releaseSlot,
  runningSandbox,
  sendJson,
  startRun,
  takeQuota,
  takeSlot,
  visitorHash,
};
