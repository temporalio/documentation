const { test } = require('node:test');
const assert = require('node:assert/strict');
const yaml = require('js-yaml');
const { canonicalUrl, buildFrontmatter } = require('./frontmatter');

function parse(block) {
  const match = block.match(/^---\n([\s\S]*?)---\n$/);
  assert.ok(match, `not a frontmatter block: ${JSON.stringify(block)}`);
  return yaml.load(match[1]);
}

test('canonical URL is the HTML page', () => {
  assert.equal(canonicalUrl('https://docs.temporal.io', 'workflows'), 'https://docs.temporal.io/workflows');
  assert.equal(
    canonicalUrl('https://docs.temporal.io/', 'develop/python/workflows/versioning'),
    'https://docs.temporal.io/develop/python/workflows/versioning'
  );
});

test('homepage canonical URL ends in a slash', () => {
  assert.equal(canonicalUrl('https://docs.temporal.io', 'index'), 'https://docs.temporal.io/');
});

test('writes every field in a fixed order', () => {
  const block = buildFrontmatter({
    lastUpdated: '2026-11-20',
    canonical: 'https://docs.temporal.io/workflows',
    description: 'What a Workflow is.',
    title: 'Temporal Workflow',
  });
  assert.equal(
    block,
    '---\n' +
      'title: Temporal Workflow\n' +
      'description: What a Workflow is.\n' +
      'canonical: https://docs.temporal.io/workflows\n' +
      "last-updated: '2026-11-20'\n" +
      '---\n'
  );
});

test('keeps the date a string when parsed', () => {
  const data = parse(buildFrontmatter({ title: 'T', lastUpdated: '2026-11-20' }));
  assert.equal(data['last-updated'], '2026-11-20');
});

test('leaves out empty fields', () => {
  const block = buildFrontmatter({
    title: 'Regions',
    description: '',
    canonical: 'https://docs.temporal.io/x',
    lastUpdated: null,
  });
  assert.deepEqual(parse(block), { title: 'Regions', canonical: 'https://docs.temporal.io/x' });
});

test('returns nothing when every field is empty', () => {
  assert.equal(buildFrontmatter({}), '');
});

test('escapes titles and descriptions that would break YAML', () => {
  const title = 'Versioning: "patching" #1 - Python SDK';
  const description = "It's a key: value pair, and [brackets] and {braces}.";
  const data = parse(buildFrontmatter({ title, description }));
  assert.equal(data.title, title);
  assert.equal(data.description, description);
});

test('keeps a long description on one line', () => {
  const description = 'word '.repeat(60).trim();
  const block = buildFrontmatter({ title: 'T', description });
  assert.deepEqual(block.trimEnd().split('\n'), ['---', 'title: T', `description: ${description}`, '---']);
  assert.equal(parse(block).description, description);
});
