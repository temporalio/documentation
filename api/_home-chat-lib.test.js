const { describe, it } = require('node:test');
const assert = require('node:assert');
const Module = require('node:module');

// Tests for api/_home-chat-lib.js. The redirect helpers need
// vercel-path-to-regexp. When it isn't installed, a stand-in lets the module
// load, and the redirect test is skipped.
let hasPathToRegexp = true;
try {
  require.resolve('vercel-path-to-regexp');
} catch {
  hasPathToRegexp = false;
  const originalLoad = Module._load;
  Module._load = function load(request, ...rest) {
    if (request === 'vercel-path-to-regexp') return { parse: () => [], pathToRegexp: () => null };
    return originalLoad.call(this, request, ...rest);
  };
}

const {
  DELIMITER,
  MAX_QUERY,
  MAX_SOURCES,
  createChunkParser,
  isSameOrigin,
  parseBody,
  shapeSources,
  toEvent,
} = require('./_home-chat-lib');
const { parseAllowlist } = require('./_retrieve-lib');

const ALLOW = parseAllowlist(['docs.temporal.io', 'temporal.io/blog', 'github.com/temporalio/sdk-go/releases']);
const THREAD = '3f2a1c9e-8b4d-4e2f-9a6b-1c2d3e4f5a6b';
const QA = 'ea8cdf61-82c1-4469-95be-ca3fa30ec267';

describe('parseBody', () => {
  it('accepts a question, trimmed, with or without a thread', () => {
    assert.deepStrictEqual(parseBody({ query: '  What is a Worker?  ' }), {
      kind: 'ask',
      query: 'What is a Worker?',
      threadId: null,
    });
    assert.deepStrictEqual(parseBody({ query: 'And Activities?', thread_id: THREAD.toUpperCase() }), {
      kind: 'followup',
      query: 'And Activities?',
      threadId: THREAD,
    });
    assert.strictEqual(parseBody({ query: 'x', thread_id: null }).kind, 'ask');
  });

  it('rejects a missing, empty, or long question and a bad thread', () => {
    assert.ok(parseBody(null).error);
    assert.ok(parseBody([]).error);
    assert.ok(parseBody({}).error);
    assert.ok(parseBody({ query: '   ' }).error);
    assert.ok(parseBody({ query: 42 }).error);
    assert.ok(parseBody({ query: 'x'.repeat(MAX_QUERY + 1) }).error);
    assert.ok(!parseBody({ query: 'x'.repeat(MAX_QUERY) }).error);
    assert.ok(parseBody({ query: 'x', thread_id: '../projects' }).error);
  });

  it('accepts an upvote or downvote on an answer and nothing else', () => {
    assert.deepStrictEqual(parseBody({ question_answer_id: QA, reaction: 'upvote' }), {
      kind: 'feedback',
      questionAnswerId: QA,
      reaction: 'upvote',
    });
    assert.strictEqual(parseBody({ question_answer_id: QA, reaction: 'downvote' }).kind, 'feedback');
    assert.ok(parseBody({ question_answer_id: QA, reaction: 'love' }).error);
    assert.ok(parseBody({ question_answer_id: 'nope', reaction: 'upvote' }).error);
    // A rating field never turns into a question.
    assert.ok(parseBody({ query: 'x', reaction: 'upvote' }).error);
  });
});

describe('isSameOrigin', () => {
  const preview = 'temporal-documentation-git-x.preview.thundergun.io';
  it('accepts a request from the same host', () => {
    assert.ok(isSameOrigin(`https://${preview}`, preview));
    assert.ok(isSameOrigin(`https://${preview}`, preview.toUpperCase()));
    assert.ok(isSameOrigin('http://localhost:3000', 'localhost:3000'));
  });
  it('rejects another site, a missing origin, and junk', () => {
    assert.ok(!isSameOrigin('https://evil.example', preview));
    assert.ok(!isSameOrigin(null, preview));
    assert.ok(!isSameOrigin(`https://${preview}`, null));
    assert.ok(!isSameOrigin('null', preview));
    assert.ok(!isSameOrigin(`https://${preview}.evil.example`, preview));
  });
});

describe('createChunkParser', () => {
  const chunk = (type, content) => `${JSON.stringify({ chunk: { type, content } })}${DELIMITER}`;

  it('joins a chunk split across reads', () => {
    const parser = createChunkParser();
    const text = chunk('partial_answer', { text: 'Hello' }) + chunk('partial_answer', { text: ' world' });
    const cut = text.indexOf(DELIMITER) - 3;
    const first = parser.push(text.slice(0, cut));
    const second = parser.push(text.slice(cut));
    assert.deepStrictEqual(first, []);
    assert.deepStrictEqual(
      second.map((c) => c.chunk.content.text),
      ['Hello', ' world']
    );
    assert.deepStrictEqual(parser.flush(), []);
  });

  it('skips text that is not JSON and counts it', () => {
    const parser = createChunkParser();
    const out = parser.push(`not json${DELIMITER}${chunk('partial_answer', { text: 'ok' })}`);
    assert.strictEqual(out.length, 1);
    assert.strictEqual(parser.skipped, 1);
  });

  it('parses a final chunk with no delimiter', () => {
    const parser = createChunkParser();
    assert.deepStrictEqual(parser.push(JSON.stringify({ chunk: { type: 'x' } })), []);
    assert.strictEqual(parser.flush().length, 1);
  });
});

describe('shapeSources', () => {
  it('keeps public sources, makes docs links relative, and dedupes pages', () => {
    const sources = shapeSources(
      [
        { source_url: 'https://docs.temporal.io/workflows#replays', title: 'Workflows' },
        { source_url: 'https://docs.temporal.io/workflows', title: 'Workflows again' },
        { source_url: 'https://temporal-community.slack.com/archives/C1/p2', title: 'Private thread' },
        { source_url: '', title: 'Custom answer' },
        { source_url: 'https://temporal.io/blog/durable-agents' },
        { source_url: 'https://github.com/temporalio/sdk-go/releases/tag/v1.30.0', title: 'v1.30.0' },
        { source_url: 'https://github.com/temporalio/edu-private/README.md', title: 'Course' },
        { source_url: 'javascript://docs.temporal.io/%0aalert(1)', title: 'Script' },
        { source_url: 'http://docs.temporal.io/insecure', title: 'Plain HTTP' },
        null,
        { title: 'No URL' },
      ],
      ALLOW,
      []
    );
    assert.deepStrictEqual(sources, [
      { title: 'Workflows', url: '/workflows#replays', external: false },
      { title: 'temporal.io/blog/durable-agents', url: 'https://temporal.io/blog/durable-agents', external: true },
      { title: 'v1.30.0', url: 'https://github.com/temporalio/sdk-go/releases/tag/v1.30.0', external: true },
    ]);
  });

  it('reads either content shape Kapa documents and caps the list', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ source_url: `https://docs.temporal.io/p${i}` }));
    assert.strictEqual(shapeSources(many, ALLOW, []).length, MAX_SOURCES);
    assert.strictEqual(shapeSources({ relevant_sources: many.slice(0, 2) }, ALLOW, []).length, 2);
    assert.deepStrictEqual(shapeSources(undefined, ALLOW, []), []);
  });

  it('follows redirects for docs pages', { skip: !hasPathToRegexp && 'vercel-path-to-regexp is not installed' }, () => {
    const { compileRedirects } = require('../bin/redirect-utils');
    const compiled = compileRedirects([{ source: '/old-page', destination: '/new-page', permanent: true }]);
    assert.deepStrictEqual(
      shapeSources([{ source_url: 'https://docs.temporal.io/old-page#x', title: 'T' }], ALLOW, compiled),
      [{ title: 'T', url: '/new-page#x', external: false }]
    );
  });
});

describe('toEvent', () => {
  const ev = (type, content) => toEvent({ chunk: { type, content } }, ALLOW, []);
  it('maps each Kapa chunk type', () => {
    assert.deepStrictEqual(ev('partial_answer', { text: 'To get' }), { type: 'text', text: 'To get' });
    assert.deepStrictEqual(ev('partial_answer', 'plain'), { type: 'text', text: 'plain' });
    assert.strictEqual(ev('partial_answer', { text: '' }), null);
    assert.deepStrictEqual(ev('identifiers', { thread_id: THREAD, question_answer_id: QA }), {
      type: 'done',
      thread_id: THREAD,
      question_answer_id: QA,
    });
    assert.deepStrictEqual(ev('identifiers', { thread_id: 'x' }), {
      type: 'done',
      thread_id: null,
      question_answer_id: null,
    });
    const sources = toEvent(
      { chunk: { type: 'relevant_sources', content: [{ source_url: 'https://docs.temporal.io/a' }] } },
      ALLOW,
      [],
      ['docs.temporal.io']
    );
    assert.strictEqual(sources.sources[0].url, '/a');
    assert.deepStrictEqual(sources.link_allowlist, ['docs.temporal.io']);
    assert.strictEqual(ev('unknown', {}), null);
    assert.strictEqual(toEvent(null, ALLOW, []), null);
  });
  it("doesn't pass Kapa's error reason to the page", () => {
    const event = ev('error', { reason: 'internal stack trace' });
    assert.strictEqual(event.type, 'error');
    assert.ok(!event.message.includes('internal'));
  });
});
