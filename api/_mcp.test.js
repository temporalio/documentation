const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const Module = require('node:module');

// Tests for api/mcp.js and api/_mcp-lib.js, with Kapa, Blob, and the Vercel
// runtime stubbed. The handler and the search core read their environment and
// hold a cache, so each case loads fresh copies.

const PATHS = ['./mcp', './_retrieve-core', './_feedback-core', './_log'].map(require.resolve);
const BASE_ENV = {
  KAPA_API_KEY: 'key',
  KAPA_PROJECT_ID: 'project',
  KAPA_INTEGRATION_ID: 'integration',
  RETRIEVE_URL_ALLOWLIST: 'docs.temporal.io',
  RETRIEVE_LOG_SALT: 'salt',
  FEEDBACK_LOG_SALT: 'fsalt',
  FEEDBACK_BLOB_READ_WRITE_TOKEN: 'ftoken',
};
const ENV_KEYS = [...Object.keys(BASE_ENV), 'BLOB_READ_WRITE_TOKEN', 'KAPA_INTEGRATION_ID_MCP'];

const originalLoad = Module._load;
const originalFetch = global.fetch;
const originalLog = console.log;
const originalError = console.error;
const originalEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));

let kapaCalls;
let blobPuts;
let blobFails;
let kapaResults;
let handler;

beforeEach(() => {
  kapaCalls = [];
  blobPuts = [];
  blobFails = false;
  kapaResults = [];
  Module._load = function load(request, ...rest) {
    if (request === '@vercel/blob') {
      return {
        put: async (pathname, body, options) => {
          if (blobFails) throw new Error('blob down');
          blobPuts.push({ pathname, body: JSON.parse(body), options });
        },
      };
    }
    if (request === '@vercel/functions') return { waitUntil: () => {} };
    return originalLoad.call(this, request, ...rest);
  };
  global.fetch = async (url, init) => {
    kapaCalls.push(JSON.parse(init.body));
    return { ok: true, status: 200, json: async () => kapaResults };
  };
  console.log = () => {};
  console.error = () => {};
  for (const key of ENV_KEYS) delete process.env[key];
  Object.assign(process.env, BASE_ENV);
  for (const path of PATHS) delete require.cache[path];
  handler = require('./mcp');
});

afterEach(() => {
  Module._load = originalLoad;
  global.fetch = originalFetch;
  console.log = originalLog;
  console.error = originalError;
  for (const key of ENV_KEYS) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
  for (const path of PATHS) delete require.cache[path];
});

const JSON_HEADERS = { 'user-agent': 'claude-code/2.1.0 (cli)', 'content-type': 'application/json' };

async function post(body, { method = 'POST', headers = JSON_HEADERS, throwingBody = false } = {}) {
  const response = {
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
    send(text) {
      this.body = text === undefined ? undefined : JSON.parse(text);
    },
  };
  const request = { method, headers, body };
  if (throwingBody) {
    Object.defineProperty(request, 'body', {
      get() {
        throw new Error('Invalid JSON');
      },
    });
  }
  await handler(request, response);
  return response;
}

const rpc = (method, params, id = 1) => ({ jsonrpc: '2.0', id, method, params });
const callTool = (args, id) => rpc('tools/call', { name: 'search_temporal_knowledge_sources', arguments: args }, id);

describe('protocol', () => {
  it('answers initialize with the requested version and the tools capability', async () => {
    const res = await post(rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'x' } }));
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.result.protocolVersion, '2025-03-26');
    assert.ok(res.body.result.capabilities.tools);
    assert.strictEqual(res.body.result.serverInfo.title, 'Temporal Docs (no sign-in)');
    assert.strictEqual(res.headers['cache-control'], 'no-store');
  });

  it('falls back to the newest version for an unknown one', async () => {
    const res = await post(rpc('initialize', { protocolVersion: '1999-01-01' }));
    assert.strictEqual(res.body.result.protocolVersion, '2025-06-18');
  });

  it('lists the search and feedback tools without calling Kapa', async () => {
    const res = await post(rpc('tools/list'));
    assert.deepStrictEqual(
      res.body.result.tools.map((tool) => tool.name),
      ['search_temporal_knowledge_sources', 'give_feedback']
    );
    assert.deepStrictEqual(res.body.result.tools[0].inputSchema.required, ['query']);
    assert.deepStrictEqual(res.body.result.tools[1].inputSchema.required, ['title', 'message']);
    assert.strictEqual(kapaCalls.length, 0);
  });

  it('answers ping', async () => {
    assert.deepStrictEqual((await post(rpc('ping'))).body.result, {});
  });

  it('returns 202 with no body for a notification', async () => {
    const res = await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
    assert.strictEqual(res.statusCode, 202);
    assert.strictEqual(res.body, undefined);
  });

  it('returns -32601 for an unknown method', async () => {
    assert.strictEqual((await post(rpc('resources/list'))).body.error.code, -32601);
  });

  it('returns -32600 for a message that is not JSON-RPC', async () => {
    assert.strictEqual((await post({ hello: 'world' })).body.error.code, -32600);
  });

  it('returns 400 for a body that is not JSON', async () => {
    const res = await post('{not json');
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.error.code, -32700);
  });

  it('returns 400 when the JSON body getter throws', async () => {
    // Vercel's req.body getter throws on a malformed JSON body.
    const res = await post(undefined, { headers: JSON_HEADERS, throwingBody: true });
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.error.code, -32700);
  });

  it('answers a batch with one response per request', async () => {
    const res = await post([rpc('ping', undefined, 1), { jsonrpc: '2.0', method: 'notifications/initialized' }, rpc('tools/list', undefined, 2)]);
    assert.strictEqual(res.statusCode, 200);
    assert.deepStrictEqual(res.body.map((item) => item.id), [1, 2]);
  });

  it('runs a batch that holds one tool call', async () => {
    kapaResults = [{ content: 'Workflows are durable.', source_url: 'https://docs.temporal.io/workflows' }];
    const res = await post([rpc('ping', undefined, 1), callTool({ query: 'retry policy' }, 2)]);
    assert.strictEqual(res.statusCode, 200);
    assert.deepStrictEqual(res.body.map((item) => item.id), [1, 2]);
    assert.strictEqual(kapaCalls.length, 1);
  });

  it('refuses a whole batch with more than one tool call, so none of them runs', async () => {
    const res = await post([callTool({ query: 'one' }, 1), callTool({ query: 'two' }, 2)]);
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.error.code, -32600);
    assert.strictEqual(kapaCalls.length, 0);
  });

  it('refuses a batch of feedback reports, so it stores none of them', async () => {
    const report = {
      title: 'Retry Policy page lists the wrong default',
      message: 'The page says the default backoff coefficient is 3.',
    };
    const feedback = (id) => rpc('tools/call', { name: 'give_feedback', arguments: report }, id);
    const res = await post([feedback(1), feedback(2), feedback(3)]);
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(blobPuts.length, 0);
  });

  it('refuses a batch of more than 10 messages', async () => {
    const res = await post(Array.from({ length: 11 }, (_, i) => rpc('ping', undefined, i + 1)));
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.error.code, -32600);
  });

  it('returns 415 for a body that is not sent as application/json', async () => {
    const body = JSON.stringify(callTool({ query: 'retry policy' }));
    for (const contentType of ['text/plain', 'application/x-www-form-urlencoded', undefined]) {
      const headers = { 'user-agent': 'x' };
      if (contentType) headers['content-type'] = contentType;
      const res = await post(body, { headers });
      assert.strictEqual(res.statusCode, 415, `content type ${contentType}`);
      assert.strictEqual(res.body.error.code, -32600);
    }
    assert.strictEqual(kapaCalls.length, 0);
  });

  it('accepts application/json with a charset', async () => {
    const res = await post(rpc('ping'), { headers: { 'content-type': 'Application/JSON; charset=utf-8' } });
    assert.strictEqual(res.statusCode, 200);
  });

  it('returns 405 for GET and DELETE', async () => {
    for (const method of ['GET', 'DELETE']) {
      const res = await post(undefined, { method });
      assert.strictEqual(res.statusCode, 405);
      assert.strictEqual(res.headers.allow, 'POST');
    }
  });
});

describe('tools/call', () => {
  it('returns Markdown with the page to cite and sends mcp as the surface', async () => {
    kapaResults = [{ content: 'Workflows are durable.', source_url: 'https://docs.temporal.io/workflows' }];
    const res = await post(callTool({ query: 'retry policy' }));
    const text = res.body.result.content[0].text;
    assert.ok(text.includes('## https://docs.temporal.io/workflows'));
    assert.ok(text.includes('Markdown: https://docs.temporal.io/workflows.md'));
    assert.ok(text.includes('Workflows are durable.'));
    assert.strictEqual(kapaCalls[0].query, 'retry policy');
    assert.strictEqual(kapaCalls[0].mcp_client_meta.name, 'claude-code');
  });

  it('applies the URL allowlist', async () => {
    kapaResults = [
      { content: 'public', source_url: 'https://docs.temporal.io/workflows' },
      { content: 'private slack thread', source_url: 'https://temporalio.slack.com/archives/C1/p1' },
    ];
    const text = (await post(callTool({ query: 'workflows' }))).body.result.content[0].text;
    assert.ok(text.includes('public'));
    assert.ok(!text.includes('private slack thread'));
  });

  it('returns custom Q&A answers that have no URL', async () => {
    kapaResults = [{ content: 'Free credits are $150.', source_url: '' }];
    const text = (await post(callTool({ query: 'free credits' }))).body.result.content[0].text;
    assert.ok(text.includes('Free credits are $150.'));
    assert.ok(!text.includes('##'));
  });

  it('says so when nothing matches', async () => {
    const text = (await post(callTool({ query: 'zzzz' }))).body.result.content[0].text;
    assert.ok(text.startsWith('No results found'));
  });

  it('returns -32602 when query is missing, empty, or not a string', async () => {
    for (const args of [{}, { query: '  ' }, { query: 5 }, undefined]) {
      assert.strictEqual((await post(callTool(args))).body.error.code, -32602);
    }
    assert.strictEqual(kapaCalls.length, 0);
  });

  it('returns -32602 for an unknown tool', async () => {
    const res = await post(rpc('tools/call', { name: 'other', arguments: {} }));
    assert.strictEqual(res.body.error.code, -32602);
  });

  it('returns a tool error for a query over the limit without calling Kapa', async () => {
    const res = await post(callTool({ query: 'a'.repeat(501) }));
    assert.strictEqual(res.body.result.isError, true);
    assert.strictEqual(kapaCalls.length, 0);
  });

  it('returns a tool error when search is not configured', async () => {
    delete process.env.RETRIEVE_URL_ALLOWLIST;
    const res = await post(callTool({ query: 'workflows' }));
    assert.strictEqual(res.body.result.isError, true);
    assert.strictEqual(kapaCalls.length, 0);
  });

  it('logs the health check as src=healthcheck and everything else as mcp', async () => {
    await post(callTool({ query: 'one' }), { headers: { ...JSON_HEADERS, 'user-agent': 'healthcheck' } });
    await post(callTool({ query: 'two' }));
    assert.strictEqual(kapaCalls[0].mcp_client_meta.name, 'healthcheck');
    assert.strictEqual(kapaCalls[0].user.unique_client_id, 'internal-check');
    assert.strictEqual(kapaCalls[1].mcp_client_meta.name, 'claude-code');
  });

  it('searches through the MCP integration when one is set, and the shared one otherwise', async () => {
    await post(callTool({ query: 'shared integration' }));
    process.env.KAPA_INTEGRATION_ID_MCP = 'mcp-integration';
    await post(callTool({ query: 'own integration' }));
    assert.strictEqual(kapaCalls[0].integration_id, 'integration');
    assert.strictEqual(kapaCalls[1].integration_id, 'mcp-integration');
  });

  it('needs only the MCP integration when the shared one is unset', async () => {
    delete process.env.KAPA_INTEGRATION_ID;
    assert.strictEqual((await post(callTool({ query: 'no integration' }))).body.result.isError, true);
    process.env.KAPA_INTEGRATION_ID_MCP = 'mcp-integration';
    const res = await post(callTool({ query: 'mcp only' }));
    assert.ok(!res.body.result.isError);
    assert.strictEqual(kapaCalls[0].integration_id, 'mcp-integration');
  });

  it('answers a repeated question from the cache', async () => {
    kapaResults = [{ content: 'a', source_url: 'https://docs.temporal.io/a' }];
    await post(callTool({ query: 'Same question' }));
    await post(callTool({ query: 'same question' }));
    assert.strictEqual(kapaCalls.length, 1);
  });

  it('does not cache a failed search', async () => {
    global.fetch = async (url, init) => {
      kapaCalls.push(JSON.parse(init.body));
      return { ok: false, status: 500, text: async () => 'boom' };
    };
    const first = await post(callTool({ query: 'x' }));
    assert.strictEqual(first.body.result.isError, true);
    await post(callTool({ query: 'x' }));
    assert.strictEqual(kapaCalls.length, 2);
  });
});

describe('give_feedback', () => {
  const MESSAGE = 'The page says three attempts but the SDK uses five.';
  const feedback = (args) => post(rpc('tools/call', { name: 'give_feedback', arguments: args }));

  it('stores a report with the mcp surface and the agent name', async () => {
    const res = await feedback({
      title: 'Wrong default',
      message: 'The page says 3 attempts.',
      category: 'documentation',
      severity: 'low',
      page_url: 'https://docs.temporal.io/workflows.md',
    });
    assert.ok(res.body.result.content[0].text.includes("You don't need to send it again"));
    assert.strictEqual(blobPuts.length, 1);
    const { pathname, body, options } = blobPuts[0];
    assert.ok(pathname.startsWith('feedback/'));
    assert.strictEqual(options.token, 'ftoken');
    assert.strictEqual(body.kind, 'report');
    assert.strictEqual(body.channel, 'agent');
    assert.strictEqual(body.src, 'mcp');
    assert.strictEqual(body.agent, 'claude-code');
    assert.strictEqual(body.category, 'documentation');
    assert.strictEqual(body.page_url, 'https://docs.temporal.io/workflows');
    assert.strictEqual(kapaCalls.length, 0);
  });

  it('does not let the caller choose the surface or channel', async () => {
    await feedback({ title: 't', message: MESSAGE, src: 'llms', agent: 'spoof', channel: 'widget' });
    assert.strictEqual(blobPuts[0].body.src, 'mcp');
    assert.strictEqual(blobPuts[0].body.agent, 'claude-code');
    assert.strictEqual(blobPuts[0].body.channel, 'agent');
  });

  it('returns the reason as a tool error when the report is rejected', async () => {
    for (const args of [{ title: 'only a title' }, { title: 't', message: 'm', category: 'nope' }, { title: 'a'.repeat(121), message: 'm' }]) {
      const res = await feedback(args);
      assert.strictEqual(res.body.result.isError, true);
    }
    assert.strictEqual(blobPuts.length, 0);
  });

  it('returns a tool error for a message too short to be useful or a placeholder', async () => {
    for (const args of [{ title: 't', message: 'm' }, { title: '<summary>', message: MESSAGE }]) {
      assert.strictEqual((await feedback(args)).body.result.isError, true);
    }
    assert.strictEqual(blobPuts.length, 0);
  });

  it('answers a scanner probe like a real report without storing it', async () => {
    const res = await feedback({ title: 'probe', message: 'x <script>alert(1)</script> and more text here' });
    assert.ok(res.body.result.content[0].text.startsWith('Thanks'));
    assert.ok(!res.body.result.isError);
    assert.strictEqual(blobPuts.length, 0);
  });

  it('returns -32602 when arguments are missing', async () => {
    assert.strictEqual((await feedback(undefined)).body.error.code, -32602);
  });

  it('returns a tool error when the Blob write fails', async () => {
    blobFails = true;
    const res = await feedback({ title: 't', message: MESSAGE });
    assert.strictEqual(res.body.result.isError, true);
  });

  it('returns a tool error when feedback is not configured', async () => {
    delete process.env.FEEDBACK_LOG_SALT;
    const res = await feedback({ title: 't', message: MESSAGE });
    assert.strictEqual(res.body.result.isError, true);
    assert.strictEqual(blobPuts.length, 0);
  });
});
