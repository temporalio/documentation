const { describe, it } = require('node:test');
const assert = require('node:assert');
const { CARD_TYPE, CARD_URL, CATALOG_TYPE, MCP_URL, aiCatalog, ardEntry, serverCard } = require('./_mcp-card-lib');
const { serveDocument } = require('./_mcp-card-serve');
const vercel = require('../vercel.json');

// Tests for the discovery documents and how they're served.

function respond() {
  return {
    headers: {},
    statusCode: null,
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    send(body) {
      this.body = body;
    },
  };
}

const serve = (request) => {
  const response = respond();
  serveDocument({ headers: {}, ...request }, response, { document: serverCard(), mediaType: CARD_TYPE });
  return response;
};

describe('documents', () => {
  it('describes one streamable-http remote at the endpoint, with no auth, tools, or credentials', () => {
    const card = serverCard();
    assert.deepStrictEqual(card.remotes, [{ type: 'streamable-http', url: MCP_URL }]);
    assert.ok(/^[a-z0-9.-]+\/[a-z0-9._-]+$/.test(card.name));
    for (const key of ['tools', 'resources', 'prompts', 'headers', 'authentication']) assert.ok(!(key in card));
    assert.ok(!JSON.stringify(card).toLowerCase().includes('token'));
  });

  it('lists the card in the catalog by URL', () => {
    const catalog = aiCatalog();
    assert.strictEqual(catalog.specVersion, '0.9');
    assert.strictEqual(catalog.entries.length, 1);
    const [entry] = catalog.entries;
    assert.strictEqual(entry.type, CARD_TYPE);
    assert.strictEqual(entry.url, CARD_URL);
    assert.ok(entry.identifier.startsWith('urn:air:docs.temporal.io:'));
    assert.ok(!('data' in entry), 'an entry has a url or data, not both');
  });

  it('builds the temporal.io manifest entry with the card inline', () => {
    const entry = ardEntry();
    assert.strictEqual(entry.type, CARD_TYPE);
    assert.deepStrictEqual(entry.data, serverCard());
    assert.ok(!('url' in entry));
    // The names temporal.io publishes in its manifest (temporalio/website-redux#1002).
    assert.strictEqual(entry.identifier, 'urn:air:temporal.io:server:temporal-docs-mcp-server');
    assert.strictEqual(entry.displayName, 'Temporal Docs MCP Server');
    assert.strictEqual(entry.data.name, 'io.temporal/docs');
    assert.strictEqual(entry.data.title, 'Temporal Docs MCP Server');
    assert.ok(entry.representativeQueries.length >= 2);
  });
});

describe('serving', () => {
  it('serves the card with its media type, CORS, caching, and an ETag', () => {
    const res = serve({ method: 'GET' });
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.headers['content-type'], `${CARD_TYPE}; charset=utf-8`);
    assert.strictEqual(res.headers['access-control-allow-origin'], '*');
    assert.strictEqual(res.headers['access-control-expose-headers'], 'ETag');
    assert.strictEqual(res.headers['cache-control'], 'public, max-age=3600');
    assert.deepStrictEqual(JSON.parse(res.body), serverCard());
  });

  it('returns 304 when If-None-Match matches, and 200 when it does not', () => {
    const tag = serve({ method: 'GET' }).headers.etag;
    const match = serve({ method: 'GET', headers: { 'if-none-match': tag } });
    assert.strictEqual(match.statusCode, 304);
    assert.strictEqual(match.body, undefined);
    assert.strictEqual(serve({ method: 'GET', headers: { 'if-none-match': '"other"' } }).statusCode, 200);
  });

  it('answers HEAD without a body, OPTIONS with 204, and other methods with 405', () => {
    assert.strictEqual(serve({ method: 'HEAD' }).body, undefined);
    assert.strictEqual(serve({ method: 'HEAD' }).statusCode, 200);
    assert.strictEqual(serve({ method: 'OPTIONS' }).statusCode, 204);
    const post = serve({ method: 'POST' });
    assert.strictEqual(post.statusCode, 405);
    assert.strictEqual(post.headers.allow, 'GET, HEAD, OPTIONS');
  });

  it('uses the catalog media type for the catalog', () => {
    const res = respond();
    serveDocument({ method: 'GET', headers: {} }, res, { document: aiCatalog(), mediaType: CATALOG_TYPE });
    assert.strictEqual(res.headers['content-type'], `${CATALOG_TYPE}; charset=utf-8`);
  });
});

describe('vercel.json routing', () => {
  it('redirects /mcp to the endpoint instead of rewriting it', () => {
    const redirect = vercel.redirects.find((rule) => rule.source === '/mcp');
    assert.strictEqual(redirect.destination, '/api/mcp');
    assert.ok(!vercel.rewrites.some((rule) => rule.source === '/mcp'));
  });

  it('rewrites the catalog path to its function ahead of the catch-all rewrites', () => {
    const index = vercel.rewrites.findIndex((rule) => rule.source === '/.well-known/ai-catalog.json');
    assert.ok(index !== -1);
    assert.strictEqual(vercel.rewrites[index].destination, '/api/ai-catalog');
    assert.strictEqual(index, 0);
  });
});
