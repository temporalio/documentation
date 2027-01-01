// Pure logic for the design-pattern live runner (api/pattern-runner/*): the
// pattern allowlist, the kill switch, the visitor's signed run token, and the
// script each run executes inside its sandbox. Nothing here does I/O, so it's
// unit-tested in _pattern-runner.test.js. See readme/PATTERN-RUNNER.md.

const crypto = require('crypto');

// The only runs a visitor can ask for. Each entry points at a runner.json
// manifest in temporalio/documentation-sdk-code-examples, which the prebuilt
// sandbox holds at REPO_DIR. CI runs the same manifests, so anything listed
// here passed there first. A language needs a `pattern-base: <language>`
// sandbox, which that repo's "Build pattern sandboxes" workflow promotes.
const PATTERNS = {
  saga: {
    typescript: { manifest: 'typescript-sandbox/src/design-patterns/saga/runner.json' },
  },
};

const REPO_DIR = '/vercel/sandbox/repo';
const SCRIPT_PATH = '/vercel/sandbox/pattern-runner-live.sh';
const UI_PORT = 8233;

// Limits. The concurrency cap is the ceiling on spend: at most CONCURRENCY_CAP
// sandboxes exist at once, each for at most RUN_TIMEOUT_MS.
const RUN_TIMEOUT_MS = 5 * 60 * 1000;
const CONCURRENCY_CAP = 5;
const DAILY_RUNS_PER_VISITOR = 20;
const VCPUS = 2;
// Launches a day across all visitors and environments. At the measured $0.0095
// for a run nobody stops, this caps Sandbox spend at $4.75 a day.
const DAILY_LAUNCH_BUDGET = 500;

// The scheduled monitor (api/pattern-runner/monitor.mjs) alerts when an hour
// crosses one of these, at most once per hour for each.
const ALERT_THRESHOLDS = {
  // Runs that ended with a status other than the manifest's expected one.
  mismatch: 1,
  // Launches that failed on our side: sandbox_error, internal_error, no_base.
  errors: 3,
  // Successful launches, a sign of unusual traffic.
  launches: 100,
  // Launches refused by the quota, the cap, or BotID, a sign of abuse.
  refusals: 50,
};
// A run's sandbox stops itself at RUN_TIMEOUT_MS. One still running this long
// after it was created has escaped that timeout, and the monitor stops it.
const ORPHAN_AFTER_MS = RUN_TIMEOUT_MS + 2 * 60 * 1000;

const COOKIE_NAME = 'pattern_runner';
const COOKIE_PATH = '/api/pattern-runner';
const RESULT_PREFIX = '::pattern-runner-result ';

// Validates a launch body. Returns { pattern, language, manifest } or { error }.
function parseLaunch(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Send a JSON object with "pattern" and "language".' };
  }
  const { pattern, language } = input;
  if (typeof pattern !== 'string' || typeof language !== 'string') {
    return { error: 'Send a JSON object with "pattern" and "language".' };
  }
  const languages = Object.hasOwn(PATTERNS, pattern) ? PATTERNS[pattern] : null;
  if (!languages) return { error: `Unknown pattern: ${pattern.slice(0, 40)}` };
  const entry = Object.hasOwn(languages, language) ? languages[language] : null;
  if (!entry) return { error: `The ${pattern} pattern can't run in ${language.slice(0, 40)}.` };
  return { pattern, language, manifest: entry.manifest };
}

// The allowlist as the status endpoint reports it: { saga: ['typescript'] }.
function availablePatterns() {
  return Object.fromEntries(Object.entries(PATTERNS).map(([name, languages]) => [name, Object.keys(languages)]));
}

// Reads the kill switch from the Global Config item `patternRunner`. Production
// reads `enabled`; preview and local development read `preview`. Anything other
// than literal `true` is off, so a missing store, item, or key keeps the runner
// off. The Redis budget flag turns it off everywhere.
function switchState(config, vercelEnv, budgetExceeded) {
  if (budgetExceeded) return { enabled: false, reason: 'budget' };
  const key = vercelEnv === 'production' ? 'enabled' : 'preview';
  const on = Boolean(config && typeof config === 'object' && config[key] === true);
  return on ? { enabled: true } : { enabled: false, reason: 'kill_switch' };
}

// Separate keys for the token signature and the IP-hash salt, both derived
// from PATTERN_RUNNER_SECRET.
function deriveKey(secret, label) {
  return crypto.createHmac('sha256', secret).update(`pattern-runner:${label}`).digest();
}

function b64url(buffer) {
  return Buffer.from(buffer).toString('base64url');
}

// The visitor's run token: which sandbox and command they own, and until when.
// It goes in an HttpOnly cookie, and the stream and stop endpoints act only on
// the sandbox it names, so nobody can watch or stop someone else's run.
function signToken(payload, secret) {
  const body = b64url(JSON.stringify(payload));
  const mac = crypto.createHmac('sha256', deriveKey(secret, 'token')).update(body).digest();
  return `${body}.${b64url(mac)}`;
}

// Returns the payload, or null when the token is malformed, forged, or past
// its `exp` (milliseconds since the epoch).
function verifyToken(token, secret, now = Date.now()) {
  if (typeof token !== 'string' || token.length > 2048) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, mac] = parts;
  const expected = crypto.createHmac('sha256', deriveKey(secret, 'token')).update(body).digest();
  const given = Buffer.from(mac, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!payload || typeof payload !== 'object') return null;
  if (typeof payload.exp !== 'number' || payload.exp <= now) return null;
  if (typeof payload.sandbox !== 'string' || typeof payload.cmd !== 'string') return null;
  return payload;
}

function readCookie(cookieHeader, name = COOKIE_NAME) {
  if (!cookieHeader) return null;
  for (const part of String(cookieHeader).split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return null;
}

function runCookie(token, maxAgeSeconds) {
  return `${COOKIE_NAME}=${token}; Path=${COOKIE_PATH}; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Strict`;
}

function clearedCookie() {
  return `${COOKIE_NAME}=; Path=${COOKIE_PATH}; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
}

// Refuses a browser request sent from another site. Requests without an
// Origin header (curl, server-to-server) pass; the cookie's SameSite=Strict
// and BotID cover the rest.
function sameOrigin(origin, host) {
  if (!origin) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

// One server-sent event. Data is JSON on a single line.
function sseEvent(event, data) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

// Splits streamed output into whole lines, keeping a partial last line for the
// next chunk. Returns { lines, rest }.
function splitLines(buffered, chunk) {
  const text = buffered + chunk;
  const lines = text.split('\n');
  const rest = lines.pop();
  return { lines: lines.map((line) => line.replace(/\r$/, '')), rest };
}

// The result line the run script prints once the Workflow finishes, or null.
function parseResultLine(line) {
  if (!line.startsWith(RESULT_PREFIX)) return null;
  try {
    const result = JSON.parse(line.slice(RESULT_PREFIX.length));
    return result && typeof result === 'object' ? result : null;
  } catch {
    return null;
  }
}

// What each run executes in its sandbox, as `bash SCRIPT_PATH <manifest>`.
// It differs from the sample repo's CI script (run-design-pattern.sh) in what
// a visitor needs: Worker and starter output goes straight to stdout so it can
// stream, the Temporal UI listens on all interfaces so its port can be
// exposed, and the dev server and Worker keep running after the result so the
// UI link works until the sandbox stops. Every sample-specific command comes
// from the manifest.
const LIVE_SCRIPT = `#!/usr/bin/env bash
set -uo pipefail

# Absolute, because the script changes into the sample's workdir below.
manifest="$(realpath "$1")"
field() { jq -r "$1" "$manifest"; }
result() { printf '${RESULT_PREFIX}%s\\n' "$1"; }

# An IP literal, not "localhost": with the network blocked, the CLI's gRPC
# client stalls on a DNS lookup for a name.
address="127.0.0.1:7233"
export TEMPORAL_ADDRESS="$address"
expected="$(field '.expect.status')"

echo "Starting the Temporal dev server"
temporal server start-dev --ip 127.0.0.1 --ui-ip 0.0.0.0 --ui-port ${UI_PORT} --log-level error >/tmp/temporal-server.log 2>&1 &
server=$!
healthy=""
for _ in $(seq 1 120); do
  if temporal operator cluster health --address "$address" >/dev/null 2>&1; then healthy=1; break; fi
  sleep 0.5
done
if [ -z "$healthy" ]; then
  cat /tmp/temporal-server.log
  result "$(jq -cn --arg e "$expected" '{status: "ERROR", expected: $e, reason: "The Temporal dev server did not start."}')"
  exit 1
fi

cd "$(field '.workdir')"
echo "Starting the Worker"
bash -c "$(field '.worker')" 2>&1 | sed -u 's/^/[worker] /' &

echo "Running the starter"
timeout 180 bash -c "$(field '.starter')" 2>&1 | sed -u 's/^/[starter] /'

workflow_id="$(temporal workflow list --address "$address" -o json --limit 1 | jq -r '.[0].execution.workflowId // empty')"
status="UNKNOWN"
if [ -n "$workflow_id" ]; then
  for _ in $(seq 1 60); do
    status="$(temporal workflow describe --address "$address" -w "$workflow_id" -o json \\
      | jq -r '.workflowExecutionInfo.status' | sed 's/^WORKFLOW_EXECUTION_STATUS_//')"
    [ "$status" != "RUNNING" ] && break
    sleep 1
  done
fi
result "$(jq -cn --arg s "$status" --arg e "$expected" --arg w "$workflow_id" '{status: $s, expected: $e, workflowId: $w}')"

# Keep the dev server and Worker up so the Temporal UI link keeps working.
wait "$server"
`;

// Redis hash keys for the event counters: one per UTC hour and one per UTC day.
function statsKeys(now = Date.now()) {
  const iso = new Date(now).toISOString();
  return { hour: `stats:${iso.slice(0, 13)}`, day: `stats:${iso.slice(0, 10)}` };
}

// The counters an event adds one to.
function statFields(type, fields = {}) {
  switch (type) {
    case 'sandbox_created':
      return ['launch'];
    case 'launch_denied':
      return [`deny:${fields.reason}`];
    case 'run_completed':
      return fields.status === fields.expected ? ['completed'] : ['completed', 'mismatch'];
    case 'sandbox_stopped':
      return [`stopped:${fields.why}`];
    case 'probe':
      return fields.ok ? ['probe:ok'] : ['probe:failed'];
    default:
      return [];
  }
}

// What the monitor does with a run sandbox: delete a stopped one, stop and
// delete one that has run past its timeout, and leave the rest alone.
function reapAction(sandbox, now = Date.now()) {
  if (sandbox.status === 'running' || sandbox.status === 'pending') {
    return now - Number(sandbox.createdAt) > ORPHAN_AFTER_MS ? 'stop' : null;
  }
  return sandbox.status === 'stopping' ? null : 'delete';
}

const count = (stats, field) => Number(stats?.[field] || 0);
const sumPrefix = (stats, prefix, fields) => fields.reduce((n, f) => n + count(stats, `${prefix}${f}`), 0);

// Alerts for one hour's counters. `day` holds the day's counters and
// `missingBases` the languages with no pattern-base sandbox (checked only while
// the runner is on). Each alert has a kind, used to send it once, and a text.
function alertsFor({ hour, day, missingBases = [] }, thresholds = ALERT_THRESHOLDS) {
  const alerts = [];
  const mismatch = count(hour, 'mismatch');
  if (mismatch >= thresholds.mismatch) {
    alerts.push({
      kind: 'mismatch',
      text: `${mismatch} run(s) ended with a different Workflow status than the manifest expects. The sample or its sandbox may be broken.`,
    });
  }
  const errors = sumPrefix(hour, 'deny:', ['sandbox_error', 'internal_error', 'no_base']);
  if (errors >= thresholds.errors) {
    alerts.push({ kind: 'errors', text: `${errors} launch(es) failed on our side this hour. Check the runtime logs.` });
  }
  const launches = count(hour, 'launch');
  if (launches >= thresholds.launches) {
    alerts.push({
      kind: 'launches',
      text: `${launches} launches this hour, more than the ${thresholds.launches} expected.`,
    });
  }
  const refusals = sumPrefix(hour, 'deny:', ['quota', 'cap', 'bot', 'daily_budget']);
  if (refusals >= thresholds.refusals) {
    alerts.push({
      kind: 'refusals',
      text: `${refusals} launches were refused by the quota, concurrency cap, budget, or BotID this hour. This may be abuse.`,
    });
  }
  if (count(day, 'deny:daily_budget') > 0) {
    alerts.push({
      kind: 'budget',
      daily: true,
      text: `The daily budget of ${DAILY_LAUNCH_BUDGET} launches is used up. Launches are refused until 00:00 UTC.`,
    });
  }
  for (const language of missingBases) {
    alerts.push({
      kind: `no_base:${language}`,
      text: `No \`pattern-base: ${language}\` sandbox exists, so ${language} launches fail. Check the "Build pattern sandboxes" workflow in documentation-sdk-code-examples.`,
    });
  }
  return alerts;
}

function slackText(alerts, env) {
  return [`*Design-pattern live runner (${env})*`, ...alerts.map((a) => `• ${a.text}`)].join('\n');
}

module.exports = {
  ALERT_THRESHOLDS,
  CONCURRENCY_CAP,
  COOKIE_NAME,
  DAILY_LAUNCH_BUDGET,
  DAILY_RUNS_PER_VISITOR,
  ORPHAN_AFTER_MS,
  LIVE_SCRIPT,
  PATTERNS,
  REPO_DIR,
  RESULT_PREFIX,
  RUN_TIMEOUT_MS,
  SCRIPT_PATH,
  UI_PORT,
  VCPUS,
  alertsFor,
  availablePatterns,
  clearedCookie,
  deriveKey,
  parseLaunch,
  parseResultLine,
  reapAction,
  readCookie,
  runCookie,
  sameOrigin,
  slackText,
  statFields,
  statsKeys,
  signToken,
  splitLines,
  sseEvent,
  switchState,
  verifyToken,
};
