import { rewrite, next } from '@vercel/functions';
import { experimentCookies } from './src/experiments/experiments.js';

export default function middleware(request) {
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
      const setCookies = experimentCookies({
        cookieHeader: request.headers.get('cookie'),
        url: request.url,
        userAgent: request.headers.get('user-agent'),
      });
      for (const cookie of setCookies) headers.append('Set-Cookie', cookie);
    } catch {
      // Assignment must never break a page: the reader sees control.
    }
  }

  return next({ headers });
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|api/|\\.well-known/|assets|img|scripts|favicon\\.ico|llms|.*\\.md$).*)',
  ],
};
