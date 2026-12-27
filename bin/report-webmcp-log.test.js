const { describe, it } = require('node:test');
const assert = require('node:assert');

const { parseArgs, summarize, renderMarkdown } = require('./report-webmcp-log');
const { readRecords } = require('./report-retrieve-log');

const records = [
  { ts: '2026-12-05T10:00:00Z', tool: 'get_page_markdown', ok: true, page: '/workflows', deployment: 'production' },
  { ts: '2026-12-05T11:00:00Z', tool: 'get_page_markdown', ok: false, page: '/workflows', deployment: 'production' },
  { ts: '2026-12-06T09:00:00Z', tool: 'search_temporal_knowledge_sources', ok: true, page: '/', deployment: 'production' },
  { ts: '2026-12-06T09:30:00Z', tool: 'set_sdk_language', ok: true, page: '/x', deployment: 'preview' },
];

describe('report-webmcp-log', () => {
  it('counts production calls by tool, day, and page', () => {
    const summary = summarize(records);
    assert.strictEqual(summary.total, 3);
    assert.strictEqual(summary.skipped, 1);
    assert.deepStrictEqual(summary.tools, [
      ['get_page_markdown', { calls: 2, failed: 1 }],
      ['search_temporal_knowledge_sources', { calls: 1, failed: 0 }],
    ]);
    assert.deepStrictEqual(summary.days, [['2026-12-05', 2], ['2026-12-06', 1]]);
    assert.deepStrictEqual(summary.pages[0], ['/workflows', 2]);
  });

  it('includes preview calls when asked', () => {
    assert.strictEqual(summarize(records, { includePreview: true }).total, 4);
  });

  it('renders a table per breakdown, and a single line when there are no calls', () => {
    const opts = { since: '2026-12-05', until: '2026-12-06', top: 15 };
    const text = renderMarkdown(summarize(records), opts);
    assert.match(text, /\| `get_page_markdown` \| 2 \| 1 \|/);
    assert.match(text, /\| 2026-12-06 \| 1 \|/);
    assert.strictEqual(renderMarkdown(summarize([]), opts), '# WebMCP tool calls, 2026-12-05 to 2026-12-06\n\n0 calls (production only).');
  });

  it('parses date options', () => {
    assert.deepStrictEqual(parseArgs(['--since', '2026-12-01', '--until', '2026-12-02']), {
      top: 15,
      since: '2026-12-01',
      until: '2026-12-02',
    });
    assert.throws(() => parseArgs(['--bogus']), /Unknown option/);
  });

  it('reads records under the webmcp-log prefix', async () => {
    const listed = [];
    const blob = {
      list: async ({ prefix }) => {
        listed.push(prefix);
        return { blobs: [{ pathname: `${prefix}a.json` }], hasMore: false };
      },
      get: async () => ({ stream: new Response(JSON.stringify(records[0])).body }),
    };
    const { records: read } = await readRecords(['2026-12-05'], blob, 'webmcp-log');
    assert.deepStrictEqual(listed, ['webmcp-log/2026-12-05/']);
    assert.deepStrictEqual(read, [records[0]]);
  });
});
