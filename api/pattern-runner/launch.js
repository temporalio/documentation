const { checkBotId } = require('botid/server');
const { header } = require('../_log');
const {
  deleteRun,
  findBase,
  logEvent,
  newRunId,
  readSwitch,
  releaseSlot,
  sendJson,
  startRun,
  takeQuota,
  takeSlot,
  visitorHash,
} = require('../_pattern-runner-core');
const {
  RUN_TIMEOUT_MS,
  parseLaunch,
  readCookie,
  runCookie,
  sameOrigin,
  signToken,
  verifyToken,
} = require('../_pattern-runner-lib');

// Starts one run of a design pattern in its own sandbox. Body:
// { "pattern": "saga", "language": "typescript" }. Checks run cheapest first,
// and every check comes before a sandbox exists. On success it sets the
// visitor's run cookie and returns the Temporal UI URL; the page then follows
// the output with GET /api/pattern-runner/stream.
module.exports = async (request, response) => {
  try {
    await launch(request, response);
  } catch (error) {
    // Redis or Global Config failed after the switch was read.
    console.error(`pattern-runner: launch error: ${error.stack || error.message}`);
    logEvent('launch_denied', { reason: 'internal_error', status: 503 });
    if (!response.headersSent)
      sendJson(response, 503, { error: 'The live runner is unavailable. Try again.', reason: 'internal_error' });
  }
};

async function launch(request, response) {
  const started = Date.now();
  const deny = (status, reason, error, fields = {}) => {
    logEvent('launch_denied', { reason, status, ...fields });
    sendJson(response, status, { error, reason });
  };

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    sendJson(response, 405, { error: 'Use POST.' });
    return;
  }
  if (!sameOrigin(header(request, 'origin'), header(request, 'host'))) {
    deny(403, 'origin', 'Cross-site requests are not allowed.');
    return;
  }

  // Vercel parses a JSON body on first access and throws if it's invalid.
  let body = null;
  try {
    body = request.body;
    if (Buffer.isBuffer(body)) body = body.toString('utf8');
    if (typeof body === 'string' && body.length <= 1024) body = JSON.parse(body);
  } catch {
    body = null;
  }
  const input = parseLaunch(body);
  if (input.error) {
    deny(400, 'input', input.error);
    return;
  }
  const { pattern, language, manifest } = input;
  const run = { pattern, language };

  const state = await readSwitch();
  if (!state.enabled) {
    deny(503, state.reason, 'The live runner is off right now.', run);
    return;
  }

  const secret = process.env.PATTERN_RUNNER_SECRET;
  if (!secret) {
    deny(500, 'config_error', 'The live runner is not configured.', run);
    return;
  }

  // BotID runs in production only. Preview builds set NODE_ENV=production, so
  // checkBotId() would run there too and refuse every request that doesn't
  // come from a page with the BotID client, such as curl tests.
  if (process.env.VERCEL_ENV === 'production') {
    let bot;
    try {
      bot = await checkBotId();
    } catch (error) {
      console.error(`pattern-runner: BotID check failed: ${error.message}`);
      deny(503, 'bot_error', 'Could not verify this request. Try again.', run);
      return;
    }
    if (bot.isBot) {
      deny(403, 'bot', 'This request looks automated.', run);
      return;
    }
  }

  const visitor = visitorHash(request, secret);
  const quota = await takeQuota(visitor);
  if (quota.reason === 'quota') {
    deny(429, 'quota', 'You have reached the daily limit for live runs. Try again tomorrow.', { ...run, visitor });
    return;
  }
  if (quota.reason === 'budget') {
    deny(503, 'daily_budget', 'The live runner has reached its limit for today. Try again tomorrow.', run);
    return;
  }

  // One run per visitor: a new launch ends the previous one.
  const previous = verifyToken(readCookie(header(request, 'cookie')), secret);
  if (previous) {
    const [usage] = await Promise.all([
      deleteRun(previous.sandbox).catch((error) => {
        console.error(`pattern-runner: ${error.message}`);
        return {};
      }),
      releaseSlot(previous.run).catch(() => {}),
    ]);
    logEvent('sandbox_stopped', { run: previous.run, sandbox: previous.sandbox, why: 'replaced', ...usage });
  }

  const runId = newRunId();
  if (!(await takeSlot(runId))) {
    await quota.refund();
    deny(503, 'cap', 'All live runners are busy. Try again in a few minutes.', run);
    return;
  }

  try {
    const base = await findBase(language);
    if (!base) {
      await Promise.all([releaseSlot(runId), quota.refund()]);
      deny(503, 'no_base', `No prebuilt ${language} sandbox is available.`, run);
      return;
    }
    const { sandbox, cmdId, uiUrl } = await startRun({ runId, base, pattern, language, manifest });
    const expires = started + RUN_TIMEOUT_MS;
    const token = signToken({ run: runId, sandbox: sandbox.name, cmd: cmdId, pattern, language, exp: expires }, secret);
    logEvent('sandbox_created', {
      ...run,
      run: runId,
      sandbox: sandbox.name,
      base: base.name,
      commit: base.commit,
      visitor,
      ms: Date.now() - started,
    });
    sendJson(
      response,
      201,
      { run: runId, pattern, language, uiUrl, expiresAt: new Date(expires).toISOString(), commit: base.commit },
      { 'Set-Cookie': runCookie(token, Math.floor(RUN_TIMEOUT_MS / 1000)) }
    );
  } catch (error) {
    await releaseSlot(runId).catch(() => {});
    console.error(`pattern-runner: launch failed: ${error.stack || error.message}`);
    deny(502, 'sandbox_error', 'The sandbox could not start. Try again.', { ...run, run: runId });
  }
}
