// Tests which paths middleware.js runs on and where it sends Markdown requests.
// Run with: node --test 'api/*.test.js'

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { pathToRegexp } = require('vercel-path-to-regexp');

const MARKDOWN_ACCEPT = 'text/markdown, text/html, */*';

async function matches(path) {
  const { config } = await import('../middleware.js');
  return config.matcher.some((source) => pathToRegexp(source).test(path));
}

test('middleware runs on page paths', async () => {
  for (const path of ['/', '/workflows', '/develop/go', '/develop/go/', '/ai/cookbook', '/v1.2/page']) {
    assert.equal(await matches(path), true, path);
  }
});

test('middleware skips files, which have no .md version', async () => {
  for (const path of [
    '/llms.txt',
    '/llms-full.txt',
    '/develop/go/llms.txt',
    '/sitemap.xml',
    '/robots.txt',
    '/favicon.ico',
    '/develop/go.md',
    '/json/stable-ip-ranges-prod.json',
    '/files/temporal-cloud-serverless-worker-role.yaml',
    '/diagrams/temporal-clients-and-server.svg',
  ]) {
    assert.equal(await matches(path), false, path);
  }
});

test('middleware skips endpoints and build assets', async () => {
  for (const path of ['/api/retrieve', '/api/mcp', '/.well-known/ai-catalog.json', '/assets/js/main.js']) {
    assert.equal(await matches(path), false, path);
  }
});

test('a page request that accepts Markdown is rewritten to the .md file', async () => {
  const { default: middleware } = await import('../middleware.js');
  for (const [path, target] of [
    ['/', '/index.md'],
    ['/develop/go', '/develop/go.md'],
    ['/develop/go/', '/develop/go.md'],
  ]) {
    const response = await middleware(
      new Request(`https://docs.temporal.io${path}`, { headers: { accept: MARKDOWN_ACCEPT } }),
    );
    assert.equal(response.headers.get('x-middleware-rewrite'), `https://docs.temporal.io${target}`);
  }
});
