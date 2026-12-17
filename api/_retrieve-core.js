const crypto = require('crypto');
const { waitUntil } = require('@vercel/functions');
const { compileRedirects } = require('../bin/redirect-utils');
const { redirects } = require('../vercel.json');
const { clientIp, header, ipHash, putRecord } = require('./_log');
const {
  droppedSources,
  isAllowedResult,
  kapaIdentity,
  parseAllowlist,
  parseList,
  shapeResults,
  validResults,
} = require('./_retrieve-lib');

// The search itself, shared by the GET endpoint (api/retrieve.js) and the MCP
// endpoint (api/mcp.js): the Kapa Retrieval call, the URL allowlist, redirect
// rewriting, and the request log. The leading underscore keeps Vercel from
// deploying this file as its own function. See readme/AGENT-RETRIEVE.md.

// Compiled once per function instance.
const compiledRedirects = compileRedirects(redirects);

const UPSTREAM_TIMEOUT_MS = 10_000;

// A new log record for one request. `fields` holds the caller-supplied values
// (q, jtb, src, agent), which are logged even when the request is rejected.
function createRecord(request, fields, started) {
  return {
    ts: new Date(started).toISOString(),
    q: fields.q ?? null,
    jtb: fields.jtb ?? null,
    src: fields.src ?? null,
    agent: fields.agent ?? null,
    ua: header(request, 'user-agent'),
    country: header(request, 'x-vercel-ip-country'),
    ip_hash: ipHash(request, process.env.RETRIEVE_LOG_SALT),
    deployment: process.env.VERCEL_ENV || 'development',
    fetched_count: null,
    dropped_count: null,
    dropped_sources: null,
    status: null,
    upstream_status: null,
    result_count: null,
    latency_ms: null,
    top_pages: [],
  };
}

// One JSON line in the runtime logs for live tailing, and one Blob per request
// for the readout, since runtime logs expire before the experiment ends. Blob
// writes happen after the response is sent, and a failed write is only logged.
function log(record) {
  console.log(JSON.stringify({ event: 'retrieve', ...record }));
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;

  const day = record.ts.slice(0, 10);
  const pathname = `retrieve-log/${day}/${record.ts}-${crypto.randomBytes(4).toString('hex')}.json`;
  waitUntil(putRecord(pathname, record).catch((error) => console.error(`retrieve: Blob write failed: ${error.message}`)));
}

async function queryKapa(query, identity, integrationId) {
  const { KAPA_API_KEY, KAPA_PROJECT_ID } = process.env;
  // No top_k: Kapa's Retrieval endpoint rejects values above its maximum of 15,
  // which is also what it returns by default, so there's no room to ask for
  // extra results to cover the ones the allowlist drops.
  //
  // No source filter either. A source group filter always adds every source in
  // Kapa's Global group, which here is all of them. source_ids_include does
  // filter as of 2026-10-30, but Kapa rejects the whole request when any ID in
  // it no longer exists, so deleting a source in Kapa failed every request. The
  // allowlist can't break that way.
  //
  // identity holds the hashed user ID and agent name for Kapa analytics.
  const body = { query, integration_id: integrationId, ...identity };

  return fetch(`https://api.kapa.ai/query/v1/projects/${KAPA_PROJECT_ID}/retrieval/`, {
    method: 'POST',
    headers: { 'X-API-KEY': KAPA_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
}

// Runs one search and fills in `record`. Returns { status, body }: the shaped
// results on 200, or { error } otherwise. The caller sends the response and
// then calls finishRecord. Results whose URL isn't covered by
// RETRIEVE_URL_ALLOWLIST are dropped. No source filter is sent to Kapa, so the
// allowlist is what keeps results from sources the public can't open, such as
// Slack channels, out of the response. The search refuses to run without it,
// so a missing variable can't expose them.
async function searchDocs({ q, src, agent, integrationId }, request, record) {
  const { KAPA_API_KEY, KAPA_PROJECT_ID } = process.env;
  // The caller can name its own Kapa integration, so its traffic shows apart in
  // Kapa analytics. The default is the one /api/retrieve uses.
  const integration = integrationId || process.env.KAPA_INTEGRATION_ID;
  const allowlist = parseAllowlist(parseList(process.env.RETRIEVE_URL_ALLOWLIST));
  if (!KAPA_API_KEY || !KAPA_PROJECT_ID || !integration || allowlist.length === 0 || !process.env.RETRIEVE_LOG_SALT) {
    return { status: 500, body: { error: 'Search is not configured.' } };
  }

  const identity = kapaIdentity({
    ip: clientIp(request),
    agent,
    src,
    salt: process.env.RETRIEVE_LOG_SALT,
  });
  let upstream;
  try {
    upstream = await queryKapa(q, identity, integration);
  } catch (error) {
    const timedOut = error.name === 'TimeoutError';
    console.error(`retrieve: Kapa request failed: ${error.message}`);
    return {
      status: timedOut ? 504 : 502,
      body: { error: timedOut ? 'Search timed out. Try again.' : 'Search is unavailable. Try again later.' },
    };
  }

  record.upstream_status = upstream.status;
  // The timeout also covers reading the body, so a slow body is a 504 too.
  let bodyTimedOut = false;
  const results = upstream.ok
    ? await upstream.json().catch((error) => {
        bodyTimedOut = error.name === 'TimeoutError';
        return null;
      })
    : null;
  if (bodyTimedOut) {
    console.error('retrieve: Kapa response timed out');
    return { status: 504, body: { error: 'Search timed out. Try again.' } };
  }
  if (!Array.isArray(results)) {
    if (upstream.ok) console.error('retrieve: Kapa response was not a JSON array');
    else console.error(`retrieve: Kapa returned ${upstream.status}: ${(await upstream.text().catch(() => '')).slice(0, 500)}`);
    return { status: 502, body: { error: 'Search is unavailable. Try again later.' } };
  }

  try {
    const valid = validResults(results);
    const kept = valid.filter((result) => isAllowedResult(result, allowlist));
    record.fetched_count = results.length;
    record.dropped_count = results.length - kept.length;
    record.dropped_sources = droppedSources(valid, allowlist);
    const shaped = shapeResults(kept, compiledRedirects);
    record.result_count = shaped.length;
    record.top_pages = shaped.slice(0, 3).map((result) => result.page_url);
    return { status: 200, body: shaped };
  } catch (error) {
    console.error(`retrieve: could not shape Kapa results: ${error.message}`);
    return { status: 502, body: { error: 'Search is unavailable. Try again later.' } };
  }
}

// Stamps the status and latency on the record and logs it.
function finishRecord(record, started, status) {
  record.status = status;
  record.latency_ms = Date.now() - started;
  log(record);
}

module.exports = { createRecord, finishRecord, searchDocs };
