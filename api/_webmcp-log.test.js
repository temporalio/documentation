const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const Module = require('node:module');

const { parseBeacon, MAX_BODY_BYTES } = require('./_webmcp-log-lib');

describe('parseBeacon', () => {
  it('accepts a JSON string, a Buffer, or an object', () => {
    const expected = { fields: { tool: 'get_page_markdown', ok: true, page: '/workflows' } };
    const body = { tool: 'get_page_markdown', ok: true, path: '/workflows' };
    assert.deepStrictEqual(parseBeacon(JSON.stringify(body)), expected);
    assert.deepStrictEqual(parseBeacon(Buffer.from(JSON.stringify(body))), expected);
    assert.deepStrictEqual(parseBeacon(body), expected);
  });

  it('keeps only the path, without query or fragment', () => {
    const parsed = parseBeacon({ tool: 'set_sdk_language', ok: false, path: '/develop/python?language=py#x' });
    assert.strictEqual(parsed.fields.page, '/develop/python');
    assert.strictEqual(parseBeacon({ tool: 'set_sdk_language', ok: true, path: 'https://evil.example/' }).fields.page, null);
    assert.strictEqual(parseBeacon({ tool: 'set_sdk_language', ok: true }).fields.page, null);
  });

  it('counts Kapa search calls', () => {
    assert.ok(parseBeacon({ tool: 'search_temporal_knowledge_sources', ok: true }).fields);
  });

  it('rejects unknown tools, a missing ok, bad JSON, and oversized bodies', () => {
    assert.deepStrictEqual(parseBeacon({ tool: 'drop_tables', ok: true }), { error: 'unknown_tool', tool: 'drop_tables' });
    assert.deepStrictEqual(parseBeacon({ tool: 'a\nb', ok: true }), { error: 'unknown_tool', tool: null });
    assert.deepStrictEqual(parseBeacon({ tool: 42, ok: true }), { error: 'unknown_tool', tool: null });
    assert.strictEqual(parseBeacon({ tool: 'x'.repeat(100), ok: true }).tool.length, 64);
    assert.deepStrictEqual(parseBeacon({ tool: 'get_page_markdown' }), { error: 'invalid_ok' });
    assert.deepStrictEqual(parseBeacon('{nope'), { error: 'invalid_json' });
    assert.deepStrictEqual(parseBeacon('x'.repeat(MAX_BODY_BYTES + 1)), { error: 'too_large' });
    assert.deepStrictEqual(parseBeacon(null), { error: 'invalid_body' });
  });
});

describe('webmcp-log handler', () => {
  const HANDLER_PATH = require.resolve('./webmcp-log');
  const LOG_PATH = require.resolve('./_log');
  const originalLoad = Module._load;
  const originalLog = console.log;
  const originalToken = process.env.BLOB_READ_WRITE_TOKEN;
  let blobPuts;
  let logged;

  beforeEach(() => {
    blobPuts = [];
    logged = [];
    Module._load = function load(request, ...rest) {
      if (request === '@vercel/blob') {
        return { put: async (pathname, body) => blobPuts.push({ pathname, body: JSON.parse(body) }) };
      }
      if (request === '@vercel/functions') return { waitUntil: () => {} };
      return originalLoad.call(this, request, ...rest);
    };
    console.log = (line) => logged.push(line);
    process.env.BLOB_READ_WRITE_TOKEN = 'token';
    delete require.cache[HANDLER_PATH];
    delete require.cache[LOG_PATH];
  });

  afterEach(() => {
    Module._load = originalLoad;
    console.log = originalLog;
    if (originalToken === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = originalToken;
  });

  async function call(method, body, headers = {}) {
    const handler = require('./webmcp-log');
    const response = {
      statusCode: null,
      headers: {},
      setHeader(key, value) { this.headers[key] = value; },
      status(code) { this.statusCode = code; return this; },
      end() { return this; },
    };
    await handler({ method, body, headers }, response);
    // Let the Blob put() promise run.
    await new Promise((resolve) => setImmediate(resolve));
    return response;
  }

  it('logs a valid beacon and stores one record', async () => {
    const response = await call('POST', JSON.stringify({ tool: 'get_section_pages', ok: true, path: '/workflows' }));
    assert.strictEqual(response.statusCode, 204);
    assert.strictEqual(logged.length, 1);
    const line = JSON.parse(logged[0]);
    assert.strictEqual(line.event, 'webmcp');
    assert.strictEqual(line.tool, 'get_section_pages');
    assert.strictEqual(blobPuts.length, 1);
    assert.match(blobPuts[0].pathname, /^webmcp-log\/\d{4}-\d{2}-\d{2}\/.+\.json$/);
    assert.deepStrictEqual(
      { tool: blobPuts[0].body.tool, ok: blobPuts[0].body.ok, page: blobPuts[0].body.page },
      { tool: 'get_section_pages', ok: true, page: '/workflows' },
    );
  });

  it('logs why it rejected a beacon, and stores nothing', async () => {
    const headers = { origin: 'https://docs.temporal.io', 'user-agent': 'test-agent' };
    assert.strictEqual((await call('POST', '{"tool":"nope","ok":true}', headers)).statusCode, 400);
    assert.strictEqual(blobPuts.length, 0);
    assert.strictEqual(logged.length, 1);
    const { ts, ...line } = JSON.parse(logged[0]);
    assert.ok(ts);
    assert.deepStrictEqual(line, {
      event: 'webmcp_rejected',
      reason: 'unknown_tool',
      tool: 'nope',
      origin: 'https://docs.temporal.io',
      ua: 'test-agent',
      deployment: process.env.VERCEL_ENV || 'development',
    });
  });

  it('logs and stores nothing for a GET', async () => {
    assert.strictEqual((await call('GET')).statusCode, 405);
    assert.strictEqual(logged.length, 0);
    assert.strictEqual(blobPuts.length, 0);
  });
});
