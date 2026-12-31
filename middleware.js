import { rewrite, next } from '@vercel/functions';
import { experimentCookies, isBot, unavailableFlagState } from './src/experiments/experiments.js';
import { loadFlagStates } from './src/experiments/amplitude.js';

// How long a page load may wait for the first download of Amplitude flag
// configs on a new middleware instance. Past it, the reader isn't assigned on
// this load and the download continues for later requests.
const FLAG_LOAD_TIMEOUT_MS = 500;

export default async function middleware(request) {
  const accept = request.headers.get('accept') || '';
  const headers = new Headers({ Vary: 'Accept, Accept-Encoding' });

  if (accept.includes('text/markdown')) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/index';
    return rewrite(new URL(`${path}.md`, request.url), { headers });
  }

  // A/B experiment assignment, on full page loads only. The HTML stays the
  // same cached file for every reader; only the Set-Cookie header differs.
  // See readme/EXPERIMENTS.md.
  if (request.method === 'GET' && accept.includes('text/html')) {
    try {
      const userAgent = request.headers.get('user-agent');
      const flagState = isBot(userAgent)
        ? null
        : await loadFlagStates({
            deploymentKey: process.env.AMPLITUDE_EXPERIMENT_SERVER_KEY,
            timeoutMs: FLAG_LOAD_TIMEOUT_MS,
          });
      const setCookies = experimentCookies({
        cookieHeader: request.headers.get('cookie'),
        url: request.url,
        userAgent,
        flagState: flagState || unavailableFlagState,
      });
      for (const cookie of setCookies) headers.append('Set-Cookie', cookie);
    } catch {
      // Assignment must never break a page: the reader sees control.
    }
  }

  return next({ headers });
}

export const config = {
  // The Amplitude Experiment SDK needs Node.js APIs.
  runtime: 'nodejs',
  // The last alternative skips every path whose last segment has a file
  // extension, such as /develop/go/llms.txt or /sitemap.xml. Files have no `.md`
  // version, so rewriting them would return a 404. No page URL contains a dot.
  matcher: ['/((?!_next/static|_next/image|api/|\\.well-known/|assets|img|scripts|.*\\.[^/]+$).*)'],
};
