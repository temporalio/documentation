const { header } = require('./_log');
const { ERRORS, agentFromUserAgent, handleMessage } = require('./_mcp-lib');
const { saveReport } = require('./_feedback-core');
const { createRecord, finishRecord, searchDocs } = require('./_retrieve-core');

// The no-auth Temporal Docs MCP Server, over the same search as /api/retrieve.
// The Kapa-hosted server at temporal.mcp.kapa.ai needs an OAuth sign-in.
// Stateless Streamable HTTP: every POST is one JSON-RPC message (or a batch)
// answered with application/json, with no sessions and no SSE stream. Served at
// /api/mcp; /mcp redirects here (vercel.json). See readme/AGENT-RETRIEVE.md.

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

// POST responses can't use the CDN cache that /api/retrieve gets, so a repeated
// question is answered from this per-instance cache instead of spending another
// Kapa query. It's short-lived and bounded.
const CACHE_TTL_MS = 60_000;
const CACHE_MAX = 200;
const cache = new Map();

function cached(key) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.value;
}

function remember(key, value) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, { at: Date.now(), value });
}

function send(response, status, body) {
  for (const [key, value] of Object.entries(HEADERS)) response.setHeader(key, value);
  response.status(status).send(body === undefined ? undefined : JSON.stringify(body));
}

// A batch may hold at most this many messages, and at most one tools/call, so
// one POST costs no more than one search or one feedback write. Without the
// limits, a single request could carry thousands of tool calls past the
// per-request firewall rate limit. MCP 2025-06-18 drops batching; the cap keeps
// it for clients on 2025-03-26 and earlier.
const MAX_BATCH = 10;
const MAX_TOOL_CALLS = 1;

// Only application/json is accepted. A browser can send text/plain, or no
// content type, from any page without a CORS preflight, which would let a page
// spend the Kapa quota through its visitors' browsers. application/json needs a
// preflight, and OPTIONS gets 405, so the browser never sends the POST.
function isJson(request) {
  const type = String(header(request, 'content-type') || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  return type === 'application/json';
}

// Vercel parses a JSON body when the content type says so, and its getter
// throws on a body that doesn't parse. A body that arrives as a string is
// parsed here. Returns undefined for anything that isn't JSON.
function readBody(request) {
  let body;
  try {
    ({ body } = request);
  } catch {
    return undefined;
  }
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return undefined;
    }
  }
  return body && typeof body === 'object' ? body : undefined;
}

module.exports = async (request, response) => {
  if (request.method !== 'POST') {
    // GET would open an SSE stream and DELETE would end a session. Neither
    // exists here, which the MCP spec allows by answering 405.
    response.setHeader('Allow', 'POST');
    send(response, 405, {
      jsonrpc: '2.0',
      id: null,
      error: {
        code: ERRORS.invalidRequest,
        message:
          'Use POST with a JSON-RPC message. This is the Temporal Docs MCP Server, which needs no sign-in: add https://docs.temporal.io/api/mcp to an MCP client. For setup instructions, see https://docs.temporal.io/with-ai#temporal-docs-mcp-server.',
      },
    });
    return;
  }

  if (!isJson(request)) {
    send(response, 415, {
      jsonrpc: '2.0',
      id: null,
      error: { code: ERRORS.invalidRequest, message: 'Send the JSON-RPC message with Content-Type: application/json.' },
    });
    return;
  }

  const message = readBody(request);
  if (message === undefined) {
    send(response, 400, { jsonrpc: '2.0', id: null, error: { code: ERRORS.parse, message: 'Body is not valid JSON.' } });
    return;
  }

  const agent = agentFromUserAgent(header(request, 'user-agent'));
  // Our daily health check sends the user agent "healthcheck", which is logged
  // as src=healthcheck like the /api/retrieve checks, so reports leave it out
  // and Kapa counts one internal user.
  const src = /^healthcheck/i.test(agent || '') ? 'healthcheck' : 'mcp';
  const search = async (q, jtb) => {
    const key = q.toLowerCase();
    const hit = cached(key);
    if (hit) return hit;

    const started = Date.now();
    const record = createRecord(request, { q, jtb, src, agent }, started);
    // MCP traffic uses its own Kapa integration when KAPA_INTEGRATION_ID_MCP is
    // set, so Kapa analytics show it apart from /api/retrieve. Unset, it shares
    // the /api/retrieve integration.
    const integrationId = process.env.KAPA_INTEGRATION_ID_MCP || undefined;
    const result = await searchDocs({ q, src, agent, integrationId }, request, record);
    finishRecord(record, started, result.status);
    // Only a successful answer is worth keeping.
    if (result.status === 200) remember(key, result);
    return result;
  };

  // The report is tagged with the surface and agent here, so a caller can't
  // choose them.
  const feedback = (input) => saveReport({ ...input, src, agent }, request);

  const batch = Array.isArray(message);
  if (batch && message.length === 0) {
    send(response, 400, { jsonrpc: '2.0', id: null, error: { code: ERRORS.invalidRequest, message: 'Empty batch.' } });
    return;
  }
  // The whole batch is refused, not only the extra calls, so nothing in it runs.
  if (batch) {
    const toolCalls = message.filter((item) => item?.method === 'tools/call').length;
    if (message.length > MAX_BATCH || toolCalls > MAX_TOOL_CALLS) {
      const limits = `at most ${MAX_BATCH} messages and ${MAX_TOOL_CALLS} tools/call`;
      send(response, 400, {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: ERRORS.invalidRequest,
          message: `A batch may hold ${limits}. Send each tool call in its own request.`,
        },
      });
      return;
    }
  }
  const responses = (await Promise.all((batch ? message : [message]).map((item) => handleMessage(item, { search, feedback })))).filter(Boolean);

  // Notifications and client responses get 202 with no body.
  if (responses.length === 0) {
    send(response, 202);
    return;
  }
  send(response, 200, batch ? responses : responses[0]);
};
