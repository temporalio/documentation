// Request checks and Kapa stream handling for api/home-chat.js, with no I/O.
// The leading underscore keeps Vercel from deploying this file as its own
// function. Tested in api/_home-chat-lib.test.js. See readme/HOME-CHAT.md.

const { DOCS_HOST, LIMITS, isAllowedResult, toMarkdownUrl } = require('./_retrieve-lib');

const DOCS_ORIGIN = `https://${DOCS_HOST}`;
// The same limit /api/retrieve puts on a question.
const MAX_QUERY = LIMITS.q;
const MAX_SOURCES = 6;
const REACTIONS = ['upvote', 'downvote'];
// Kapa ends each JSON chunk of a streamed answer with U+241E, the symbol for
// record separator.
const DELIMITER = '␞';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value) {
  return typeof value === 'string' && UUID.test(value);
}

// The body is either a question, { query, thread_id? }, where thread_id
// continues an earlier conversation, or a rating, { question_answer_id,
// reaction }. Returns { kind, ... } or { error }.
function parseBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Send a JSON object.' };

  if ('reaction' in body || 'question_answer_id' in body) {
    if (!isUuid(body.question_answer_id)) return { error: 'question_answer_id must be a UUID.' };
    if (!REACTIONS.includes(body.reaction)) return { error: 'reaction must be upvote or downvote.' };
    return { kind: 'feedback', questionAnswerId: body.question_answer_id.toLowerCase(), reaction: body.reaction };
  }

  if (typeof body.query !== 'string' || !body.query.trim()) return { error: 'query is required.' };
  const query = body.query.trim();
  if (query.length > MAX_QUERY) return { error: `query must be ${MAX_QUERY} characters or fewer.` };
  if (body.thread_id !== undefined && body.thread_id !== null && !isUuid(body.thread_id)) {
    return { error: 'thread_id must be a UUID.' };
  }
  return {
    kind: body.thread_id ? 'followup' : 'ask',
    query,
    threadId: body.thread_id ? body.thread_id.toLowerCase() : null,
  };
}

// Whether the request came from a page on the same deployment: its Origin
// header names the host the request was sent to. Browsers send Origin on every
// POST, so a missing header means a script, not the page. This keeps other
// sites from spending the Kapa quota through their visitors' browsers; it
// doesn't stop a script that sets the header itself.
function isSameOrigin(origin, host) {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

// Splits Kapa's streamed text into JSON chunks. push() takes decoded text and
// returns the chunks it completed; a chunk split across reads waits for the
// rest. Text that isn't JSON is skipped and counted in `skipped`.
function createChunkParser() {
  let buffer = '';
  const parser = {
    skipped: 0,
    push(text) {
      buffer += text;
      const parts = buffer.split(DELIMITER);
      buffer = parts.pop();
      return parts.flatMap((part) => {
        if (!part.trim()) return [];
        try {
          return [JSON.parse(part)];
        } catch {
          parser.skipped += 1;
          return [];
        }
      });
    },
    // Kapa ends every chunk with the delimiter, so leftover text is a cut-off
    // chunk. It's parsed if it happens to be complete JSON.
    flush() {
      const rest = buffer;
      buffer = '';
      return rest.trim() ? parser.push(`${rest}${DELIMITER}`) : [];
    },
  };
  return parser;
}

// A label for a source with no title: the docs path, or the host and path.
function sourceTitle(source, url) {
  if (typeof source.title === 'string' && source.title.trim()) return source.title.trim();
  try {
    const parsed = new URL(url);
    return `${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}`;
  } catch {
    return url;
  }
}

// The sources Kapa used, reduced to ones the public can open. Kapa's list may
// include private sources such as Slack, so only URLs covered by
// RETRIEVE_URL_ALLOWLIST are kept, the same rule /api/retrieve applies. Custom
// Q&A answers have no URL and nothing to link, so they're left out. Docs URLs
// follow vercel.json redirects and become site-relative, so the preview links
// to its own pages.
function shapeSources(content, allowlist, compiledRedirects) {
  const list = Array.isArray(content)
    ? content
    : Array.isArray(content?.relevant_sources)
      ? content.relevant_sources
      : [];
  const seen = new Set();
  const sources = [];
  for (const source of list) {
    if (!source || typeof source.source_url !== 'string' || !source.source_url.startsWith('https://')) continue;
    if (!isAllowedResult(source, allowlist)) continue;
    const { page_url: pageUrl } = toMarkdownUrl(source.source_url, compiledRedirects);
    const url = pageUrl.startsWith(`${DOCS_ORIGIN}/`) ? pageUrl.slice(DOCS_ORIGIN.length) : pageUrl;
    const key = url.replace(/#.*$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    sources.push({ title: sourceTitle(source, pageUrl), url, external: !url.startsWith('/') });
    if (sources.length === MAX_SOURCES) break;
  }
  return sources;
}

// Maps one Kapa chunk to the event the page reads, or null to drop it.
// Events: { type: 'sources', sources, link_allowlist }, { type: 'text', text },
// { type: 'done', thread_id, question_answer_id }, { type: 'error', message }.
// `link_allowlist` holds the RETRIEVE_URL_ALLOWLIST entries, so the page can
// make the same choice for links inside the answer text. The handler holds
// back `done` until the stream ends, since only a complete answer is done.
function toEvent(chunk, allowlist, compiledRedirects, allowlistEntries = []) {
  const type = chunk?.chunk?.type;
  const content = chunk?.chunk?.content;
  if (type === 'relevant_sources') {
    return {
      type: 'sources',
      sources: shapeSources(content, allowlist, compiledRedirects),
      link_allowlist: allowlistEntries,
    };
  }
  if (type === 'partial_answer') {
    const text = typeof content === 'string' ? content : content?.text;
    return typeof text === 'string' && text ? { type: 'text', text } : null;
  }
  if (type === 'identifiers') {
    return {
      type: 'done',
      thread_id: isUuid(content?.thread_id) ? content.thread_id : null,
      question_answer_id: isUuid(content?.question_answer_id) ? content.question_answer_id : null,
    };
  }
  if (type === 'error') {
    // Kapa's reason is logged, not shown: it can describe internals.
    return { type: 'error', message: "Ask AI couldn't finish this answer. Try again." };
  }
  return null;
}

module.exports = {
  DELIMITER,
  MAX_QUERY,
  MAX_SOURCES,
  createChunkParser,
  isSameOrigin,
  isUuid,
  parseBody,
  shapeSources,
  toEvent,
};
