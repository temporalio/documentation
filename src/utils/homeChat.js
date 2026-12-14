// Browser side of the /home-next prototype's inline Ask AI: calls
// /api/home-chat and reads the answer it streams back. See
// readme/HOME-CHAT.md. Tested in src/utils/homeChat.test.mjs.

export const HOME_CHAT_ENDPOINT = '/api/home-chat';
const DOCS_ORIGIN = 'https://docs.temporal.io';

// A request the endpoint answered with an error before streaming started.
export class HomeChatError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HomeChatError';
    this.status = status;
  }
}

// Reads a stream of JSON lines and calls onEvent for each one. Lines that
// aren't JSON are skipped.
export async function readEvents(body, onEvent) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const emit = (line) => {
    if (!line.trim()) return;
    try {
      onEvent(JSON.parse(line));
    } catch {
      // A broken line can't be shown; the next ones still can.
    }
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    lines.forEach(emit);
  }
  buffer += decoder.decode();
  emit(buffer);
}

async function errorFrom(response) {
  const body = await response.json().catch(() => null);
  return new HomeChatError(response.status, body?.error || "Ask AI isn't available right now. Try again later.");
}

// Asks a question, or a follow-up when threadId is set, and calls onEvent for
// each event in the answer. Throws HomeChatError when the endpoint refuses,
// and the fetch error (an AbortError when `signal` fires) when the request
// fails.
export async function requestAnswer({ query, threadId = null, signal, onEvent, fetchImpl = fetch }) {
  const response = await fetchImpl(HOME_CHAT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(threadId ? { query, thread_id: threadId } : { query }),
    signal,
  });
  if (!response.ok || !response.body) throw await errorFrom(response);
  await readEvents(response.body, onEvent);
}

// Sends an upvote or downvote for one answer. Resolves true when it was saved.
export async function rateAnswer(questionAnswerId, reaction, fetchImpl = fetch) {
  try {
    const response = await fetchImpl(HOME_CHAT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question_answer_id: questionAnswerId, reaction }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Whether a URL is covered by allowlist entries of the form `host` or
// `host/path/prefix`, matching whole path segments. The same rule as
// isAllowed() in api/_retrieve-lib.js, which the endpoint applies to sources.
export function isAllowedUrl(url, entries) {
  const host = url.hostname.toLowerCase();
  return entries.some((entry) => {
    const slash = entry.indexOf('/');
    const entryHost = (slash === -1 ? entry : entry.slice(0, slash)).toLowerCase();
    const path = slash === -1 ? '' : entry.slice(slash).replace(/\/+$/, '');
    return entryHost === host && (path === '' || url.pathname === path || url.pathname.startsWith(`${path}/`));
  });
}

// How a link in an answer should open: a docs page as a site-relative path,
// so it stays on this deployment, or an https link on an allowlisted site as an
// external URL. Returns null for anything else, which is shown as plain text:
// links to private sources such as Slack, other protocols, and paths a browser
// would resolve to another site, such as `/\example.com`.
export function answerLink(href, allowlist = []) {
  if (typeof href !== 'string' || !href || href.startsWith('#') || href.includes('\\')) return null;
  if (!href.startsWith('/') && !/^https?:\/\//i.test(href)) return null;
  let url;
  try {
    url = new URL(href, DOCS_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin === DOCS_ORIGIN) return { href: `${url.pathname}${url.search}${url.hash}`, external: false };
  if (url.protocol !== 'https:' || !isAllowedUrl(url, allowlist)) return null;
  return { href: url.href, external: true };
}
