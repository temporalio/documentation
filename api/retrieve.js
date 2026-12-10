const { LIMITS, USAGE, parseParams } = require('./_retrieve-lib');
const { createRecord, finishRecord, searchDocs } = require('./_retrieve-core');

// Public, no-auth search over Temporal's docs for agents, proxying Kapa's
// Retrieval API with a server-side key. Part of the agent-discoverable search
// experiment; see readme/AGENT-RETRIEVE.md. The search itself is in
// api/_retrieve-core.js, which api/mcp.js shares.

// No CORS headers: agents call this from a server or a tool, and a wildcard
// would let any web page spend the Kapa quota through its visitors' browsers.
const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Robots-Tag': 'noindex, nofollow',
};

// The CDN caches a successful answer, so a repeated question doesn't call Kapa
// again. A cache hit never reaches the function, so it isn't logged. Errors are
// never cached.
const CACHE_OK = 'public, s-maxage=300, stale-while-revalidate=60';
const CACHE_NONE = 'no-store';

function send(response, status, body) {
  for (const [key, value] of Object.entries(HEADERS)) response.setHeader(key, value);
  response.setHeader('Cache-Control', status === 200 ? CACHE_OK : CACHE_NONE);
  response.status(status).send(body === undefined ? undefined : JSON.stringify(body));
}

module.exports = async (request, response) => {
  if (request.method === 'OPTIONS') {
    send(response, 204);
    return;
  }
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET, OPTIONS');
    send(response, 405, { error: 'Use GET.', usage: USAGE });
    return;
  }

  const started = Date.now();
  const { searchParams } = new URL(request.url, 'https://docs.temporal.io');
  const parsed = parseParams(searchParams);
  // A rejected request still records who sent it and from where.
  const raw = (name) => searchParams.get(name)?.trim().slice(0, LIMITS[name]) || null;
  const record = createRecord(
    request,
    {
      q: parsed.params?.q ?? searchParams.get('q')?.slice(0, 200) ?? null,
      jtb: parsed.params ? parsed.params.jtb : raw('jtb'),
      src: parsed.params ? parsed.params.src : raw('src'),
      agent: parsed.params ? parsed.params.agent : raw('agent'),
    },
    started
  );

  const finish = (status, body) => {
    finishRecord(record, started, status);
    send(response, status, body);
  };

  if (parsed.error) {
    finish(400, { error: parsed.error, usage: USAGE });
    return;
  }

  const { status, body } = await searchDocs(parsed.params, request, record);
  finish(status, body);
};
