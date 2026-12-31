const { readSwitch, sendJson } = require('../_pattern-runner-core');
const { availablePatterns } = require('../_pattern-runner-lib');

// Whether the live runner is on, and which patterns and languages it can run.
// The Run button asks this first and stays hidden while the runner is off.
// Cached at the CDN for 15 seconds, so flipping the kill switch takes effect
// within about that long.
module.exports = async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    sendJson(response, 405, { error: 'Use GET.' });
    return;
  }
  const state = await readSwitch();
  sendJson(
    response,
    200,
    { enabled: state.enabled, patterns: state.enabled ? availablePatterns() : {} },
    { 'Cache-Control': 'public, max-age=0, s-maxage=15, stale-while-revalidate=15' }
  );
};
