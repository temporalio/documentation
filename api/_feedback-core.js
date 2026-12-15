const { compileRedirects } = require('../bin/redirect-utils');
const { redirects } = require('../vercel.json');
const { header, ipHash, putRecord } = require('./_log');
const { newId, entryPath, parseSubmission } = require('./_feedback-lib');
const { probeReason } = require('./_feedback-probe');

// The store step shared by api/feedback.js and the MCP endpoint (api/mcp.js),
// so reports from both pass the same checks and read together in the daily
// digest. The leading underscore keeps
// Vercel from deploying this file as its own function. See readme/FEEDBACK.md.

// Compiled once per function instance.
const compiledRedirects = compileRedirects(redirects);

// Writes one feedback record to the private Blob store, unless it's a security
// scanner's probe. A probe gets the same answer as a real report, so the
// scanner learns nothing from it, but it isn't stored. Returns { dropped } with
// the name of the rule it matched (the log names the rule and nothing the
// sender sent), { dropped: null } when the record was stored, or { failed: true }
// when the write failed. Feedback that isn't stored is lost, so the write
// finishes before the caller answers.
async function storeRecord(pathname, record, token) {
  const dropped = probeReason(record);
  if (dropped) return { dropped };
  try {
    await putRecord(pathname, record, { token });
  } catch (error) {
    console.error(`feedback: Blob write failed: ${error.message}`);
    return { failed: true };
  }
  return { dropped: null };
}

// Stores one agent report for the MCP endpoint, with the checks and record
// shape of the agent path in api/feedback.js. `input` holds the report fields. Returns { status, body }: 202 with the new
// ID, 400 with the reason the report was rejected, or 500 or 503 when feedback
// isn't configured or couldn't be saved. Free text goes to the private Blob
// store only; the runtime log line holds metadata.
async function saveReport(input, request) {
  const salt = process.env.FEEDBACK_LOG_SALT;
  const blobToken = process.env.FEEDBACK_BLOB_READ_WRITE_TOKEN;
  if (!salt || !blobToken) return { status: 500, body: { error: 'Feedback is not configured.' } };

  const parsed = parseSubmission({ ...input, channel: 'agent' }, { method: 'POST', compiledRedirects });
  if (parsed.error) return { status: 400, body: { error: parsed.error } };

  const started = new Date();
  const { fields } = parsed;
  const id = newId(started);
  const record = {
    id,
    ts: started.toISOString(),
    kind: 'report',
    channel: 'agent',
    ...fields,
    ua: header(request, 'user-agent'),
    country: header(request, 'x-vercel-ip-country'),
    ip_hash: ipHash(request, salt),
    deployment: process.env.VERCEL_ENV || 'development',
  };

  const stored = await storeRecord(entryPath(id), record, blobToken);
  const line = {
    event: 'feedback',
    ts: record.ts,
    method: 'MCP',
    kind: 'report',
    channel: 'agent',
    category: fields.category,
    severity: fields.severity,
    agent: fields.agent,
    src: fields.src,
    id,
    status: stored.failed ? 503 : 202,
    ...(stored.dropped ? { dropped: stored.dropped } : {}),
  };
  console.log(JSON.stringify(line));
  if (stored.failed) return { status: 503, body: { error: "Feedback couldn't be saved. Try again later." } };
  return { status: 202, body: { id } };
}

module.exports = { saveReport, storeRecord };
