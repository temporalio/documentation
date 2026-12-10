const { compileRedirects } = require('../bin/redirect-utils');
const { redirects } = require('../vercel.json');
const { clientIp, header, ipHash } = require('./_log');
const { kapaIdentity, parseAllowlist, parseList } = require('./_retrieve-lib');
const { createChunkParser, isSameOrigin, parseBody, toEvent } = require('./_home-chat-lib');

// Ask AI answers for the /home-next prototype, shown on the page instead of in
// the Kapa widget. Proxies Kapa's streamed Chat API with a server-side key and
// streams the answer back as one JSON event per line. Preview deployments
// only. See readme/HOME-CHAT.md.

const KAPA_API = 'https://api.kapa.ai/query/v1';
// Long answers take Kapa well over 10 seconds to finish. vercel.json gives the
// function 60 seconds, so this leaves time to end the response cleanly.
const UPSTREAM_TIMEOUT_MS = 55_000;
const FEEDBACK_TIMEOUT_MS = 10_000;

const compiledRedirects = compileRedirects(redirects);

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

function send(response, status, body) {
  for (const [key, value] of Object.entries(HEADERS)) response.setHeader(key, value);
  response.status(status).send(JSON.stringify(body));
}

// One JSON line per request in the runtime logs. The question is logged so the
// team can read what was asked during the prototype; the caller's IP is not.
function log(record) {
  console.log(JSON.stringify({ event: 'home-chat', ...record }));
}

// The same parsing as api/mcp.js: Vercel parses a JSON body, but a request
// without a JSON content type arrives as a string.
function readBody(request) {
  const { body } = request;
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return undefined;
    }
  }
  return body && typeof body === 'object' ? body : undefined;
}

function kapaHeaders() {
  return { 'X-API-KEY': process.env.KAPA_API_KEY, 'Content-Type': 'application/json' };
}

async function sendFeedback(parsed, identity, response, record) {
  const body = { question_answer_id: parsed.questionAnswerId, reaction: parsed.reaction };
  if (identity.user?.unique_client_id) body.user_identifier = identity.user.unique_client_id;
  let upstream;
  try {
    upstream = await fetch(`${KAPA_API}/feedback/upsert/`, {
      method: 'POST',
      headers: kapaHeaders(),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(FEEDBACK_TIMEOUT_MS),
    });
  } catch (error) {
    console.error(`home-chat: Kapa feedback request failed: ${error.message}`);
    record.status = 502;
    send(response, 502, { error: "Your rating wasn't saved. Try again." });
    return;
  }
  record.upstream_status = upstream.status;
  if (!upstream.ok) {
    console.error(
      `home-chat: Kapa feedback returned ${upstream.status}: ${(await upstream.text().catch(() => '')).slice(0, 500)}`
    );
    record.status = 502;
    send(response, 502, { error: "Your rating wasn't saved. Try again." });
    return;
  }
  record.status = 200;
  send(response, 200, { ok: true });
}

// Errors Kapa returns before the answer starts, as the status and message the
// page shows.
function upstreamError(status, isFollowup) {
  if (status === 429) return [429, 'Ask AI is busy. Try again in a minute.'];
  if (isFollowup && (status === 404 || status === 400 || status === 422)) {
    return [409, "This conversation can't continue. Start a new question."];
  }
  return [502, "Ask AI isn't available right now. Try again later."];
}

async function streamAnswer(parsed, identity, allowlist, allowlistEntries, response, record) {
  const { KAPA_PROJECT_ID, KAPA_INTEGRATION_ID_HOME } = process.env;
  const url = parsed.threadId
    ? `${KAPA_API}/threads/${parsed.threadId}/chat/stream/`
    : `${KAPA_API}/projects/${KAPA_PROJECT_ID}/chat/stream/`;

  // Stop asking Kapa when the reader leaves or starts another question.
  const cancel = new AbortController();
  response.on('close', () => cancel.abort());
  const signal = AbortSignal.any([cancel.signal, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)]);

  let upstream;
  try {
    upstream = await fetch(url, {
      method: 'POST',
      headers: kapaHeaders(),
      body: JSON.stringify({ query: parsed.query, integration_id: KAPA_INTEGRATION_ID_HOME, ...identity }),
      signal,
    });
  } catch (error) {
    if (cancel.signal.aborted) {
      record.outcome = 'reader-left';
      return;
    }
    const timedOut = error.name === 'TimeoutError';
    console.error(`home-chat: Kapa request failed: ${error.message}`);
    record.status = timedOut ? 504 : 502;
    send(response, record.status, {
      error: timedOut
        ? 'Ask AI took too long to answer. Try again.'
        : "Ask AI isn't available right now. Try again later.",
    });
    return;
  }

  record.upstream_status = upstream.status;
  if (!upstream.ok || !upstream.body) {
    console.error(
      `home-chat: Kapa returned ${upstream.status}: ${(await upstream.text().catch(() => '')).slice(0, 500)}`
    );
    const [status, message] = upstreamError(upstream.status, Boolean(parsed.threadId));
    record.status = status;
    send(response, status, { error: message });
    return;
  }

  record.status = 200;
  response.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  response.status(200);

  const write = (event) => response.write(`${JSON.stringify(event)}\n`);
  const parser = createChunkParser();
  const decoder = new TextDecoder();
  // Kapa sends the identifiers last, but `done` is only written once the
  // stream has ended, so a reader never sees a finished answer that's still
  // arriving or that broke off.
  let identifiers = null;
  let failed = false;
  const handle = (chunks) => {
    for (const chunk of chunks) {
      if (failed) return;
      if (chunk?.chunk?.type === 'error') {
        console.error(`home-chat: Kapa stream error: ${String(chunk.chunk.content?.reason ?? '').slice(0, 500)}`);
      }
      const event = toEvent(chunk, allowlist, compiledRedirects, allowlistEntries);
      if (!event) continue;
      if (event.type === 'done') {
        identifiers = event;
        continue;
      }
      if (event.type === 'sources') record.source_count = event.sources.length;
      if (event.type === 'text') record.answer_chars += event.text.length;
      if (event.type === 'error') {
        failed = true;
        record.outcome = 'error';
      }
      write(event);
    }
  };

  try {
    const reader = upstream.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      handle(parser.push(decoder.decode(value, { stream: true })));
      // Nothing follows an error, so stop reading instead of holding the
      // function open until Kapa finishes.
      if (failed) {
        await reader.cancel().catch(() => {});
        break;
      }
    }
    if (!failed) {
      handle(parser.push(decoder.decode()));
      handle(parser.flush());
    }
  } catch (error) {
    if (cancel.signal.aborted) {
      record.outcome = 'reader-left';
      response.end();
      return;
    }
    console.error(`home-chat: Kapa stream failed: ${error.message}`);
  }
  if (parser.skipped) console.error(`home-chat: skipped ${parser.skipped} chunks that weren't JSON`);
  if (!failed && identifiers) {
    record.outcome = 'done';
    write(identifiers);
  } else if (!failed) {
    record.outcome = 'cut-off';
    write({ type: 'error', message: 'The answer was cut off. Try again.' });
  }
  response.end();
}

module.exports = async (request, response) => {
  const started = Date.now();
  const record = {
    ts: new Date(started).toISOString(),
    kind: null,
    q: null,
    reaction: null,
    status: null,
    upstream_status: null,
    outcome: null,
    source_count: null,
    answer_chars: 0,
    ip_hash: ipHash(request, process.env.RETRIEVE_LOG_SALT),
    deployment: process.env.VERCEL_ENV || 'development',
  };
  const reject = (status, error) => {
    record.status = status;
    send(response, status, { error });
  };

  try {
    // A prototype endpoint: it isn't served from the production site.
    if (process.env.VERCEL_ENV === 'production') return reject(404, 'Not found.');
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      return reject(405, 'Use POST.');
    }
    const host = header(request, 'x-forwarded-host') || header(request, 'host');
    if (!isSameOrigin(header(request, 'origin'), host))
      return reject(403, 'Ask AI only answers requests from this site.');

    const { KAPA_API_KEY, KAPA_PROJECT_ID, KAPA_INTEGRATION_ID_HOME, RETRIEVE_LOG_SALT } = process.env;
    const allowlistEntries = parseList(process.env.RETRIEVE_URL_ALLOWLIST);
    const allowlist = parseAllowlist(allowlistEntries);
    if (!KAPA_API_KEY || !KAPA_PROJECT_ID || !KAPA_INTEGRATION_ID_HOME || !RETRIEVE_LOG_SALT || !allowlist.length) {
      console.error('home-chat: missing configuration; see readme/HOME-CHAT.md');
      return reject(500, "Ask AI isn't configured on this deployment.");
    }

    const parsed = parseBody(readBody(request));
    if (parsed.error) return reject(400, parsed.error);
    record.kind = parsed.kind;
    record.q = parsed.query ?? null;
    record.reaction = parsed.reaction ?? null;

    const identity = kapaIdentity({ ip: clientIp(request), agent: null, src: 'home', salt: RETRIEVE_LOG_SALT });
    if (parsed.kind === 'feedback') {
      await sendFeedback(parsed, identity, response, record);
    } else {
      await streamAnswer(parsed, identity, allowlist, allowlistEntries, response, record);
    }
    return undefined;
  } finally {
    record.latency_ms = Date.now() - started;
    log(record);
  }
};
