import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  HOME_CHAT_ENDPOINT,
  HomeChatError,
  answerLink,
  isAllowedUrl,
  rateAnswer,
  readEvents,
  requestAnswer,
} from './homeChat.js';

// Tests for src/utils/homeChat.js, the browser side of the /home-next
// prototype's inline Ask AI.

function streamOf(parts) {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const part of parts) controller.enqueue(encoder.encode(part));
      controller.close();
    },
  });
}

describe('readEvents', () => {
  it('joins lines split across reads and skips broken ones', async () => {
    const seen = [];
    await readEvents(streamOf(['{"type":"te', 'xt","text":"a"}\nnot json\n', '{"type":"done"}']), (e) => seen.push(e));
    assert.deepStrictEqual(seen, [{ type: 'text', text: 'a' }, { type: 'done' }]);
  });

  it('keeps a multi-byte character split across reads', async () => {
    const bytes = new TextEncoder().encode('{"type":"text","text":"é"}\n');
    const cut = bytes.length - 4;
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(bytes.slice(0, cut));
        controller.enqueue(bytes.slice(cut));
        controller.close();
      },
    });
    const seen = [];
    await readEvents(body, (e) => seen.push(e));
    assert.strictEqual(seen[0].text, 'é');
  });
});

describe('requestAnswer', () => {
  it('posts a question, then a follow-up with its thread', async () => {
    const calls = [];
    const fetchImpl = async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) });
      return new Response('{"type":"text","text":"hi"}\n', { status: 200 });
    };
    const seen = [];
    await requestAnswer({ query: 'q', onEvent: (e) => seen.push(e), fetchImpl });
    await requestAnswer({ query: 'q2', threadId: 't', onEvent: () => {}, fetchImpl });
    assert.strictEqual(calls[0].url, HOME_CHAT_ENDPOINT);
    assert.deepStrictEqual(calls[0].body, { query: 'q' });
    assert.deepStrictEqual(calls[1].body, { query: 'q2', thread_id: 't' });
    assert.deepStrictEqual(seen, [{ type: 'text', text: 'hi' }]);
  });

  it("throws the endpoint's error message with its status", async () => {
    const fetchImpl = async () => new Response('{"error":"Ask AI is busy."}', { status: 429 });
    await assert.rejects(requestAnswer({ query: 'q', onEvent: () => {}, fetchImpl }), (error) => {
      assert.ok(error instanceof HomeChatError);
      assert.strictEqual(error.status, 429);
      assert.strictEqual(error.message, 'Ask AI is busy.');
      return true;
    });
    const html = async () => new Response('<html>', { status: 500 });
    await assert.rejects(requestAnswer({ query: 'q', onEvent: () => {}, fetchImpl: html }), /isn't available/);
  });
});

describe('rateAnswer', () => {
  it('resolves whether the rating was saved', async () => {
    let body;
    const ok = await rateAnswer('id', 'upvote', async (url, options) => {
      body = JSON.parse(options.body);
      return new Response('{}', { status: 200 });
    });
    assert.ok(ok);
    assert.deepStrictEqual(body, { question_answer_id: 'id', reaction: 'upvote' });
    assert.strictEqual(await rateAnswer('id', 'upvote', async () => new Response('', { status: 502 })), false);
    assert.strictEqual(
      await rateAnswer('id', 'upvote', async () => {
        throw new Error('offline');
      }),
      false
    );
  });
});

describe('answerLink', () => {
  const ALLOW = ['docs.temporal.io', 'temporal.io/blog', 'github.com/temporalio/sdk-go/releases'];

  it('keeps docs links on this deployment', () => {
    assert.deepStrictEqual(answerLink('/workflows#replay', ALLOW), { href: '/workflows#replay', external: false });
    assert.deepStrictEqual(answerLink('https://docs.temporal.io/workflows?x=1#y', ALLOW), {
      href: '/workflows?x=1#y',
      external: false,
    });
  });

  it('opens allowlisted https links outside the site', () => {
    assert.deepStrictEqual(answerLink('https://temporal.io/blog/x', ALLOW), {
      href: 'https://temporal.io/blog/x',
      external: true,
    });
    assert.deepStrictEqual(answerLink('https://github.com/temporalio/sdk-go/releases/tag/v1', ALLOW), {
      href: 'https://github.com/temporalio/sdk-go/releases/tag/v1',
      external: true,
    });
  });

  it('shows other links as plain text', () => {
    for (const href of [
      'https://temporal-community.slack.com/archives/C1/p1',
      'https://github.com/temporalio/edu-private',
      'https://temporal.io/blogger',
      'http://temporal.io/blog/x',
      'javascript:alert(1)',
      '//evil.example/x',
      '/\\evil.example',
      '#top',
      'relative/path',
      undefined,
    ]) {
      assert.strictEqual(answerLink(href, ALLOW), null, String(href));
    }
    assert.strictEqual(answerLink('https://temporal.io/blog/x'), null);
  });
});

describe('isAllowedUrl', () => {
  it('matches whole path segments, ignoring host case and a trailing slash', () => {
    assert.ok(isAllowedUrl(new URL('https://TEMPORAL.io/blog'), ['temporal.io/blog/']));
    assert.ok(!isAllowedUrl(new URL('https://temporal.io/blog-old'), ['temporal.io/blog']));
  });
});
