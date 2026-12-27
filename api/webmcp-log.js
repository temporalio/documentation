// Counts WebMCP tool calls on docs pages. src/client/webmcp sends one beacon per
// call with the tool name, whether it succeeded, and the page path, nothing the
// agent sent or received. See readme/WEBMCP.md#measuring-use.
const crypto = require('crypto');
const { waitUntil } = require('@vercel/functions');
const { header, putRecord } = require('./_log');
const { parseBeacon } = require('./_webmcp-log-lib');

// One JSON line in the runtime logs for live tailing, and one Blob per call for
// bin/report-webmcp-log.js, since runtime logs expire within days. The Blob write
// happens after the response is sent, and a failed write is only logged.
function log(record) {
  console.log(JSON.stringify({ event: 'webmcp', ...record }));
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  const day = record.ts.slice(0, 10);
  const pathname = `webmcp-log/${day}/${record.ts}-${crypto.randomBytes(4).toString('hex')}.json`;
  waitUntil(putRecord(pathname, record).catch((error) => console.error(`webmcp-log: Blob write failed: ${error.message}`)));
}

// A rejected beacon gets a runtime log line only, never a Blob record, so the
// endpoint still can't be used to fill the store. The origin and user agent tell a
// docs page calling a tool missing from KNOWN_TOOLS apart from a scanner or bot.
function logRejection(request, parsed) {
  const line = {
    event: 'webmcp_rejected',
    ts: new Date().toISOString(),
    reason: parsed.error,
    tool: parsed.tool ?? null,
    origin: header(request, 'origin'),
    ua: (header(request, 'user-agent') || '').slice(0, 300) || null,
    deployment: process.env.VERCEL_ENV || 'development',
  };
  console.log(JSON.stringify(line));
}

module.exports = async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    response.status(405).end();
    return;
  }
  const parsed = parseBeacon(request.body);
  if (parsed.error) {
    logRejection(request, parsed);
    // A beacon's response is never read, so the status is only for logs and tests.
    response.status(400).end();
    return;
  }
  log({ ts: new Date().toISOString(), ...parsed.fields, deployment: process.env.VERCEL_ENV || 'development' });
  response.status(204).end();
};
