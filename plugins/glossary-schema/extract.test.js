const { describe, it } = require('node:test');
const assert = require('node:assert');
const { extractTerms } = require('./extract');
const glossarySchemaRemarkPlugin = require('./remarkPlugin');

const text = (value) => ({ type: 'text', value });
const heading = (depth, children, data) => ({ type: 'heading', depth, children, ...(data && { data }) });
const paragraph = (...children) => ({ type: 'paragraph', children });
const link = (url, label) => ({ type: 'link', url, children: [text(label)] });

const tree = {
  type: 'root',
  children: [
    paragraph(text('This glossary defines the terms.')),
    heading(4, [link('/activities', 'Activity')], { id: 'activity' }),
    paragraph(text('An Activity is a function.\nIt runs as a step in a '), link('/workflows', 'Workflow'), text('.')),
    { type: 'html', value: '<!-- _Tags: [term](/tags/term)_ -->' },
    heading(4, [link('/encyclopedia/detecting-activity-failures#activity-heartbeat', 'Activity Heartbeat')], {
      id: 'activity-heartbeat',
    }),
    paragraph(text('An Activity Heartbeat is a ping.')),
    paragraph(text('Each ping reports progress.')),
    heading(4, [text('Nexus Endpoint')]),
    paragraph(text('A Nexus Endpoint is a reverse proxy for '), { type: 'inlineCode', value: 'Nexus' }, text(' calls.')),
    heading(4, [link('/cli', 'Temporal CLI'), { type: 'mdxTextExpression', value: '/* #cli */' }], { id: 'cli' }),
    paragraph(text('The Temporal CLI is a tool.')),
    heading(4, [link('/empty', 'No description')], { id: 'no-description' }),
    heading(2, [text('Deprecated terms')]),
    heading(4, [text('tctl')]),
    paragraph(text('tctl is deprecated.')),
  ],
};

describe('extractTerms', () => {
  const terms = extractTerms(tree);

  it('collects each depth-4 heading with the plain text of the paragraphs under it', () => {
    assert.deepStrictEqual(terms[0], {
      id: 'activity',
      name: 'Activity',
      description: 'An Activity is a function. It runs as a step in a Workflow.',
      link: '/activities',
    });
  });

  it('joins multi-paragraph entries and ignores the tags comment', () => {
    assert.strictEqual(terms[1].description, 'An Activity Heartbeat is a ping. Each ping reports progress.');
  });

  it('handles unlinked headings, inline code, and a slug fallback when Docusaurus has not set an id', () => {
    assert.deepStrictEqual(terms[2], {
      id: 'nexus-endpoint',
      name: 'Nexus Endpoint',
      description: 'A Nexus Endpoint is a reverse proxy for Nexus calls.',
    });
  });

  it('uses the explicit heading id and drops the id comment from the name', () => {
    assert.strictEqual(terms[3].id, 'cli');
    assert.strictEqual(terms[3].name, 'Temporal CLI');
  });

  it('skips terms with no description and stops at the deprecated section', () => {
    assert.deepStrictEqual(
      terms.map((term) => term.id),
      ['activity', 'activity-heartbeat', 'nexus-endpoint', 'cli'],
    );
  });
});

describe('glossarySchemaRemarkPlugin', () => {
  const run = (filePath) => {
    const frontMatter = { id: 'glossary' };
    glossarySchemaRemarkPlugin({ files: ['docs/glossary.md'] })(tree, { path: filePath, data: { frontMatter } });
    return frontMatter;
  };

  it('adds definedTerms to the configured page', () => {
    assert.strictEqual(run('/site/docs/glossary.md').definedTerms.length, 4);
  });

  it('leaves other pages alone', () => {
    assert.strictEqual(run('/site/docs/encyclopedia/glossary.md').definedTerms, undefined);
    assert.strictEqual(run('/site/docs/workflows.mdx').definedTerms, undefined);
  });
});
