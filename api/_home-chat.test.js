const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const Module = require('node:module');
const { EventEmitter } = require('node:events');

// Tests for the request handler in api/home-chat.js, with Kapa stubbed. The
// handler reads its environment per request, but the modules it loads need
// packages this test replaces: @vercel/blob (through api/_log.js), and
// vercel-path-to-regexp when it isn't installed.

const HANDLER_PATH = require.resolve('./home-chat');
const HOST = 'temporal-documentation-git-x.preview.thundergun.io';
const THREAD = '3f2a1c9e-8b4d-4e2f-9a6b-1c2d3e4f5a6b';
const QA = 'ea8cdf61-82c1-4469-95be-ca3fa30ec267';
const DELIMITER = '␞';

const BASE_ENV = {
  VERCEL_ENV: 'preview',
  KAPA_API_KEY: 'key',
  KAPA_PROJECT_ID: 'project',
  KAPA_INTEGRATION_ID_HOME: 'home-integration',
  RETRIEVE_URL_ALLOWLIST: 'docs.temporal.io',
  RETRIEVE_LOG_SALT: 'salt',
};

let hasPathToRegexp = true;
try {
  require.resolve('vercel-path-to-regexp');
} catch {
  hasPathToRegexp = false;
}

const originalLoad = Module._load;
const originalFetch = global.fetch;
const originalLog = console.log;
const originalError = console.error;
const originalEnv = Object.fromEntries(Object.keys(BASE_ENV).map((key) => [key, process.env[key]]));

let kapaCalls;
let kapaReply;
let logged;
let errors;

function kapaText(chunks) {
  return chunks.map((chunk) => `${JSON.stringify({ chunk })}${DELIMITER}`).join('');
}

function kapaStream(chunks) {
  return new Response(kapaText(chunks), { status: 200 });
}

// A Kapa response delivered in pieces of `size` bytes, so a chunk, and the
// bytes of one character, can be split across reads.
function kapaStreamInPieces(chunks, size) {
  const bytes = new TextEncoder().encode(kapaText(chunks));
  return new Response(
    new ReadableStream({
      start(controller) {
        for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size));
        controller.close();
      },
    }),
    { status: 200 }
  );
}

function fakeRequest({ method = 'POST', body, origin = `https://${HOST}`, host = HOST, forwardedHost } = {}) {
  const headers = { host, 'x-real-ip': '203.0.113.9' };
  if (forwardedHost) headers['x-forwarded-host'] = forwardedHost;
  if (origin) headers.origin = origin;
  return { method, headers, body };
}

function fakeResponse() {
  const response = new EventEmitter();
  Object.assign(response, {
    statusCode: null,
    headers: {},
    chunks: [],
    ended: false,
    setHeader(key, value) {
      this.headers[key.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    send(body) {
      this.chunks.push(body);
      this.ended = true;
    },
    write(text) {
      this.chunks.push(text);
    },
    end() {
      this.ended = true;
    },
  });
  return response;
}

async function call(request) {
  delete require.cache[HANDLER_PATH];
  const handler = require('./home-chat');
  const response = fakeResponse();
  await handler(request, response);
  return response;
}

const json = (response) => JSON.parse(response.chunks.join(''));
const events = (response) =>
  response.chunks
    .join('')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

beforeEach(() => {
  Module._load = function load(request, ...rest) {
    if (request === '@vercel/blob') return { put: async () => ({}) };
    if (request === 'vercel-path-to-regexp' && !hasPathToRegexp) return { parse: () => [], pathToRegexp: () => null };
    return originalLoad.call(this, request, ...rest);
  };
  Object.assign(process.env, BASE_ENV);
  kapaCalls = [];
  kapaReply = () => kapaStream([]);
  logged = [];
  errors = [];
  global.fetch = async (url, options) => {
    kapaCalls.push({ url, options, body: JSON.parse(options.body) });
    return kapaReply(url, options);
  };
  console.log = (line) => logged.push(JSON.parse(line));
  console.error = (line) => errors.push(line);
});

afterEach(() => {
  Module._load = originalLoad;
  global.fetch = originalFetch;
  console.log = originalLog;
  console.error = originalError;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe('home-chat guards', () => {
  it('is not served in production', async () => {
    process.env.VERCEL_ENV = 'production';
    const response = await call(fakeRequest({ body: { query: 'hi' } }));
    assert.strictEqual(response.statusCode, 404);
    assert.strictEqual(kapaCalls.length, 0);
  });

  it('accepts only POST from the same site', async () => {
    assert.strictEqual((await call(fakeRequest({ method: 'GET' }))).statusCode, 405);
    assert.strictEqual(
      (await call(fakeRequest({ body: { query: 'hi' }, origin: 'https://evil.example' }))).statusCode,
      403
    );
    assert.strictEqual((await call(fakeRequest({ body: { query: 'hi' }, origin: null }))).statusCode, 403);
    assert.strictEqual(kapaCalls.length, 0);
    // Behind Vercel's proxy, the public host is in x-forwarded-host.
    const proxied = fakeRequest({ body: { query: 'hi' }, host: 'internal', forwardedHost: HOST });
    assert.strictEqual((await call(proxied)).statusCode, 200);
  });

  it('returns 500 until every variable is set', async () => {
    for (const key of [
      'KAPA_API_KEY',
      'KAPA_PROJECT_ID',
      'KAPA_INTEGRATION_ID_HOME',
      'RETRIEVE_LOG_SALT',
      'RETRIEVE_URL_ALLOWLIST',
    ]) {
      Object.assign(process.env, BASE_ENV);
      delete process.env[key];
      const response = await call(fakeRequest({ body: { query: 'hi' } }));
      assert.strictEqual(response.statusCode, 500, key);
    }
    assert.strictEqual(kapaCalls.length, 0);
  });

  it('rejects a bad body, including a string that is not JSON', async () => {
    assert.strictEqual((await call(fakeRequest({ body: { query: '' } }))).statusCode, 400);
    assert.strictEqual((await call(fakeRequest({ body: 'not json' }))).statusCode, 400);
    assert.strictEqual((await call(fakeRequest({ body: '"a string"' }))).statusCode, 400);
    assert.strictEqual((await call(fakeRequest({ body: JSON.stringify({ query: 'ok' }) }))).statusCode, 200);
  });
});

describe('home-chat answers', () => {
  it('streams sources, text, and identifiers from a new conversation', async () => {
    kapaReply = () =>
      kapaStream([
        {
          type: 'relevant_sources',
          content: [
            { source_url: 'https://docs.temporal.io/workflows', title: 'Workflows' },
            { source_url: 'https://temporal-community.slack.com/archives/C1/p1', title: 'Private' },
          ],
        },
        { type: 'partial_answer', content: { text: 'A Workflow ' } },
        { type: 'partial_answer', content: { text: 'is durable.' } },
        { type: 'identifiers', content: { thread_id: THREAD, question_answer_id: QA } },
      ]);
    const response = await call(fakeRequest({ body: { query: 'What is a Workflow?' } }));

    assert.strictEqual(response.statusCode, 200);
    assert.match(response.headers['content-type'], /ndjson/);
    assert.strictEqual(kapaCalls[0].url, 'https://api.kapa.ai/query/v1/projects/project/chat/stream/');
    assert.strictEqual(kapaCalls[0].options.headers['X-API-KEY'], 'key');
    assert.strictEqual(kapaCalls[0].body.integration_id, 'home-integration');
    assert.strictEqual(kapaCalls[0].body.query, 'What is a Workflow?');
    assert.match(kapaCalls[0].body.user.unique_client_id, /^[0-9a-f]{32}$/);

    assert.deepStrictEqual(events(response), [
      {
        type: 'sources',
        sources: [{ title: 'Workflows', url: '/workflows', external: false }],
        link_allowlist: ['docs.temporal.io'],
      },
      { type: 'text', text: 'A Workflow ' },
      { type: 'text', text: 'is durable.' },
      { type: 'done', thread_id: THREAD, question_answer_id: QA },
    ]);
    assert.ok(response.ended);
    assert.strictEqual(logged.length, 1);
    assert.strictEqual(logged[0].event, 'home-chat');
    assert.strictEqual(logged[0].kind, 'ask');
    assert.strictEqual(logged[0].outcome, 'done');
    assert.strictEqual(logged[0].source_count, 1);
    assert.strictEqual(logged[0].answer_chars, 22);
    assert.ok(!JSON.stringify(logged[0]).includes('203.0.113.9'));
  });

  it('reads chunks and characters split across reads', async () => {
    kapaReply = () =>
      kapaStreamInPieces(
        [
          { type: 'partial_answer', content: { text: 'Déjà vu ' } },
          { type: 'partial_answer', content: { text: 'again.' } },
          { type: 'identifiers', content: { thread_id: THREAD, question_answer_id: QA } },
        ],
        3
      );
    const list = events(await call(fakeRequest({ body: { query: 'q' } })));
    assert.strictEqual(
      list
        .filter((e) => e.type === 'text')
        .map((e) => e.text)
        .join(''),
      'Déjà vu again.'
    );
    assert.strictEqual(list.at(-1).type, 'done');
  });

  it('sends done only after the whole answer, even if Kapa sends the identifiers early', async () => {
    kapaReply = () =>
      kapaStream([
        { type: 'identifiers', content: { thread_id: THREAD, question_answer_id: QA } },
        { type: 'partial_answer', content: { text: 'Late text' } },
      ]);
    const list = events(await call(fakeRequest({ body: { query: 'q' } })));
    assert.deepStrictEqual(
      list.map((e) => e.type),
      ['text', 'done']
    );
  });

  it('stops at a Kapa error, even if identifiers follow', async () => {
    kapaReply = () =>
      kapaStream([
        { type: 'partial_answer', content: { text: 'Part' } },
        { type: 'error', content: { reason: 'failed' } },
        { type: 'identifiers', content: { thread_id: THREAD, question_answer_id: QA } },
      ]);
    const list = events(await call(fakeRequest({ body: { query: 'q' } })));
    assert.deepStrictEqual(
      list.map((e) => e.type),
      ['text', 'error']
    );
    assert.strictEqual(logged.at(-1).outcome, 'error');
  });

  it('stops reading Kapa after an error chunk', async () => {
    let cancelled = false;
    kapaReply = () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(kapaText([{ type: 'error', content: { reason: 'x' } }])));
          },
          cancel() {
            cancelled = true;
          },
        }),
        { status: 200 }
      );
    const response = await call(fakeRequest({ body: { query: 'q' } }));
    assert.ok(cancelled);
    assert.ok(response.ended);
    assert.deepStrictEqual(
      events(response).map((e) => e.type),
      ['error']
    );
  });

  it('ends with a cut-off error when the Kapa stream fails partway', async () => {
    let reads = 0;
    kapaReply = () =>
      new Response(
        new ReadableStream({
          // The first read returns part of the answer, and the second fails.
          pull(controller) {
            if (reads++ === 0) {
              controller.enqueue(
                new TextEncoder().encode(kapaText([{ type: 'partial_answer', content: { text: 'a' } }]))
              );
            } else {
              controller.error(new Error('socket hang up'));
            }
          },
        }),
        { status: 200 }
      );
    const list = events(await call(fakeRequest({ body: { query: 'q' } })));
    assert.deepStrictEqual(
      list.map((e) => e.type),
      ['text', 'error']
    );
    assert.strictEqual(logged.at(-1).outcome, 'cut-off');
    assert.ok(errors.some((line) => line.includes('socket hang up')));
  });

  it('stops asking Kapa when the reader leaves', async () => {
    let upstreamSignal;
    kapaReply = (url, options) => {
      upstreamSignal = options.signal;
      return new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(
              new TextEncoder().encode(kapaText([{ type: 'partial_answer', content: { text: 'a' } }]))
            );
            options.signal.addEventListener('abort', () => controller.error(options.signal.reason));
          },
        }),
        { status: 200 }
      );
    };
    delete require.cache[HANDLER_PATH];
    const handler = require('./home-chat');
    const response = fakeResponse();
    const done = handler(fakeRequest({ body: { query: 'q' } }), response);
    await new Promise((resolve) => setTimeout(resolve, 10));
    response.emit('close');
    await done;
    assert.ok(upstreamSignal.aborted);
    assert.ok(response.ended);
    assert.strictEqual(logged.at(-1).outcome, 'reader-left');
  });

  it('continues a conversation in its thread', async () => {
    await call(fakeRequest({ body: { query: 'And in Go?', thread_id: THREAD } }));
    assert.strictEqual(kapaCalls[0].url, `https://api.kapa.ai/query/v1/threads/${THREAD}/chat/stream/`);
  });

  it('ends with an error event when the answer is cut off or Kapa reports an error', async () => {
    kapaReply = () => kapaStream([{ type: 'partial_answer', content: { text: 'Half' } }]);
    let list = events(await call(fakeRequest({ body: { query: 'q' } })));
    assert.strictEqual(list.at(-1).type, 'error');
    assert.strictEqual(logged.at(-1).outcome, 'cut-off');

    kapaReply = () => kapaStream([{ type: 'error', content: { reason: 'secret detail' } }]);
    list = events(await call(fakeRequest({ body: { query: 'q' } })));
    assert.deepStrictEqual(
      list.map((e) => e.type),
      ['error']
    );
    assert.ok(!JSON.stringify(list).includes('secret'));
    assert.ok(errors.some((line) => line.includes('secret detail')));
  });

  it('maps Kapa failures before the answer starts', async () => {
    kapaReply = () => new Response('slow down', { status: 429 });
    assert.strictEqual((await call(fakeRequest({ body: { query: 'q' } }))).statusCode, 429);

    kapaReply = () => new Response('no thread', { status: 404 });
    assert.strictEqual((await call(fakeRequest({ body: { query: 'q', thread_id: THREAD } }))).statusCode, 409);

    kapaReply = () => new Response('boom', { status: 500 });
    const response = await call(fakeRequest({ body: { query: 'q' } }));
    assert.strictEqual(response.statusCode, 502);
    assert.ok(!json(response).error.includes('boom'));

    kapaReply = () => {
      throw Object.assign(new Error('timed out'), { name: 'TimeoutError' });
    };
    assert.strictEqual((await call(fakeRequest({ body: { query: 'q' } }))).statusCode, 504);
  });
});

describe('home-chat ratings', () => {
  it('sends an upvote to Kapa with the hashed user', async () => {
    kapaReply = () => new Response('{}', { status: 200 });
    const response = await call(fakeRequest({ body: { question_answer_id: QA, reaction: 'upvote' } }));
    assert.strictEqual(response.statusCode, 200);
    assert.deepStrictEqual(json(response), { ok: true });
    assert.strictEqual(kapaCalls[0].url, 'https://api.kapa.ai/query/v1/feedback/upsert/');
    assert.strictEqual(kapaCalls[0].body.question_answer_id, QA);
    assert.strictEqual(kapaCalls[0].body.reaction, 'upvote');
    assert.match(kapaCalls[0].body.user_identifier, /^[0-9a-f]{32}$/);
    assert.strictEqual(logged[0].kind, 'feedback');
    assert.strictEqual(logged[0].reaction, 'upvote');
    assert.strictEqual(logged[0].q, null);
  });

  it('reports a rating Kapa refused', async () => {
    kapaReply = () => new Response('{"detail":"bad"}', { status: 422 });
    const response = await call(fakeRequest({ body: { question_answer_id: QA, reaction: 'downvote' } }));
    assert.strictEqual(response.statusCode, 502);
    assert.ok(errors.some((line) => line.includes('422')));
  });
});
