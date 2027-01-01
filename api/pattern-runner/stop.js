const { header } = require('../_log');
const { deleteRun, logEvent, releaseSlot, sendJson } = require('../_pattern-runner-core');
const { clearedCookie, readCookie, sameOrigin, verifyToken } = require('../_pattern-runner-lib');

// Ends the visitor's run: stops and deletes its sandbox and frees its
// concurrency slot. The page calls this when the runner closes, including from
// navigator.sendBeacon on page unload, so it accepts any POST body.
module.exports = async (request, response) => {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    sendJson(response, 405, { error: 'Use POST.' });
    return;
  }
  if (!sameOrigin(header(request, 'origin'), header(request, 'host'))) {
    sendJson(response, 403, { error: 'Cross-site requests are not allowed.' });
    return;
  }
  const secret = process.env.PATTERN_RUNNER_SECRET;
  const token = secret && verifyToken(readCookie(header(request, 'cookie')), secret);
  if (!token) {
    sendJson(response, 204, undefined, { 'Set-Cookie': clearedCookie() });
    return;
  }
  let usage;
  try {
    usage = await deleteRun(token.sandbox);
  } catch (error) {
    console.error(`pattern-runner: stop failed: ${error.message}`);
    sendJson(response, 502, { error: 'Could not stop the sandbox. It stops on its own within five minutes.' });
    return;
  }
  await releaseSlot(token.run).catch(() => {});
  logEvent('sandbox_stopped', { run: token.run, sandbox: token.sandbox, why: 'visitor', ...usage });
  sendJson(response, 204, undefined, { 'Set-Cookie': clearedCookie() });
};
