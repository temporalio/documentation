const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { normalizeUrl, buildUrlIndex, lookup } = require('./docs-url-to-file.js');

describe('normalizeUrl', () => {
  it('strips host, hash, query, and slashes', () => {
    assert.strictEqual(
      normalizeUrl('https://docs.temporal.io/handling-messages/#finishing-message-handlers'),
      'handling-messages'
    );
    assert.strictEqual(normalizeUrl('/references/workflow-task-errors?utm_source=kapa'), 'references/workflow-task-errors');
  });

  it('strips the .md suffix of a Markdown URL', () => {
    assert.strictEqual(normalizeUrl('https://docs.temporal.io/list-filter.md'), 'list-filter');
  });

  it('maps the site root to index', () => {
    assert.strictEqual(normalizeUrl('https://docs.temporal.io/'), 'index');
    assert.strictEqual(normalizeUrl('/'), 'index');
  });
});

describe('buildUrlIndex and lookup', () => {
  function fixture() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'url-to-file-'));
    const write = (rel, body) => {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), body);
    };
    write('docs/encyclopedia/handling-messages.mdx', '---\nid: handling-messages\nslug: /handling-messages\n---\n');
    write('docs/references/workflow-task-errors.mdx', '---\nid: workflow-task-errors\n---\n');
    write('docs/best-practices/index.mdx', '---\nid: index\nslug: /best-practices\n---\n');
    return root;
  }

  it('resolves a frontmatter slug, a path-based URL, and an index page', () => {
    const index = buildUrlIndex({ siteDir: fixture(), targets: [{ docsDir: 'docs', routeBasePath: '/' }] });
    assert.strictEqual(lookup(index, 'https://docs.temporal.io/handling-messages'), path.join('docs', 'encyclopedia', 'handling-messages.mdx'));
    assert.strictEqual(lookup(index, '/references/workflow-task-errors#cause-unhandled-update'), path.join('docs', 'references', 'workflow-task-errors.mdx'));
    assert.strictEqual(lookup(index, '/best-practices/'), path.join('docs', 'best-practices', 'index.mdx'));
  });

  it('returns null for a URL with no page', () => {
    const index = buildUrlIndex({ siteDir: fixture(), targets: [{ docsDir: 'docs', routeBasePath: '/' }] });
    assert.strictEqual(lookup(index, '/no-such-page'), null);
  });
});
