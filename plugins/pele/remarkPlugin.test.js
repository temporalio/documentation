const { describe, it } = require('node:test');
const assert = require('node:assert');
const peleRemarkPlugin = require('./remarkPlugin');
const { measurer } = require('./remarkPlugin');

function code(value, line = 10) {
  return { type: 'code', lang: 'mermaid', value, position: { start: { line } } };
}

function run(children, path = '/docs/example.mdx') {
  const tree = { type: 'root', children };
  peleRemarkPlugin()(tree, { path });
  return tree;
}

describe('peleRemarkPlugin', () => {
  it('replaces a mermaid code block with a MermaidDiagram element holding the SVG', () => {
    const tree = run([code('flowchart LR\n  A --> B')]);
    const [node] = tree.children;
    assert.equal(node.type, 'mdxJsxFlowElement');
    assert.equal(node.name, 'MermaidDiagram');
    const svg = node.attributes.find((a) => a.name === 'svg').value;
    assert.match(svg, /^<svg /);
    assert.match(svg, /data-id="A"/);
  });

  it('leaves other code blocks alone, including nested ones', () => {
    const js = { type: 'code', lang: 'js', value: 'x' };
    const nested = { type: 'mdxJsxFlowElement', name: 'TabItem', children: [code('sequenceDiagram\n  A->>B: hi')] };
    const tree = run([js, nested]);
    assert.strictEqual(tree.children[0], js);
    assert.equal(tree.children[1].children[0].name, 'MermaidDiagram');
  });

  it('lets two copies of a diagram share a page without clashing element ids', () => {
    const tree = run([code('flowchart LR\n  A --> B'), code('flowchart LR\n  A --> B')]);
    const ids = tree.children.flatMap((n) => [...n.attributes[0].value.matchAll(/[\s<]id="([^"]+)"/g)].map((m) => m[1]));
    assert.equal(new Set(ids).size, ids.length);
  });

  it('keeps classDef class names on nodes so site CSS can color them', () => {
    const tree = run([code('flowchart TD\n  A --> B\n  classDef success stroke-width:1px\n  class B success')]);
    assert.match(tree.children[0].attributes[0].value, /class="pele-node [^"]*success"/);
  });

  it('fails with the page and line when a diagram does not parse', () => {
    assert.throws(() => run([code('flowchart LR\n  A -->', 40)], '/docs/broken.mdx'), /Mermaid diagram at \/docs\/broken\.mdx:4\d could not be rendered/);
  });
});

describe('measurer', () => {
  it('scales with font size and is wider in bold', () => {
    const regular = measurer.width('Workflow', 16, 0);
    assert.ok(regular > 40 && regular < 100, `unexpected width ${regular}`);
    assert.equal(measurer.width('Workflow', 32, 0), regular * 2);
    assert.ok(measurer.width('Workflow', 16, 1) > regular);
  });

  it('measures characters outside ASCII', () => {
    assert.ok(measurer.width('→', 16, 0) > 0);
    assert.ok(measurer.width('漢', 16, 0) >= 16);
  });
});
