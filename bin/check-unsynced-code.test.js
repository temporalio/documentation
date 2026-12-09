const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
  normalize,
  containsLines,
  parseSourceFile,
  findInExamples,
  unsyncedBlocks,
  pageFolder,
  planFiles,
  fileContents,
  renderMarkdown,
  renderExamplesPr,
} = require('./check-unsynced-code.js');

const fence = (lang, code) => `\`\`\`${lang}\n${code}\n\`\`\`\n`;

describe('normalize', () => {
  it('drops blank lines and surrounding whitespace', () => {
    assert.deepStrictEqual(normalize('  a()\n\n\tb()  \n'), ['a()', 'b()']);
  });
});

describe('containsLines', () => {
  it('finds consecutive lines', () => {
    assert.ok(containsLines(['a', 'b', 'c', 'd'], ['b', 'c']));
  });

  it('rejects lines that are present but not consecutive', () => {
    assert.ok(!containsLines(['a', 'b', 'c'], ['a', 'c']));
  });

  it('rejects an empty needle', () => {
    assert.ok(!containsLines(['a'], []));
  });
});

describe('parseSourceFile', () => {
  it('reads snippets without their marker lines', () => {
    const { snippets, lines } = parseSourceFile('x = 1\n# @@@SNIPSTART py-a\ny = 2\n# @@@SNIPEND\n');
    assert.deepStrictEqual(snippets, [{ id: 'py-a', lines: ['y = 2'] }]);
    assert.deepStrictEqual(lines, ['x = 1', 'y = 2']);
  });

  it('reads nested snippets and the PHP whole-file marker', () => {
    const source = '<?php // @@@SNIPSTART php-outer ?>\n<?php\nclass A {\n    // @@@SNIPSTART php-inner\n    f();\n    // @@@SNIPEND\n}\n// @@@SNIPEND\n';
    const { snippets } = parseSourceFile(source);
    assert.deepStrictEqual(snippets, [
      { id: 'php-inner', lines: ['f();'] },
      { id: 'php-outer', lines: ['<?php', 'class A {', 'f();', '}'] },
    ]);
  });
});

describe('findInExamples', () => {
  const examples = {
    sources: [
      {
        path: 'python-sandbox/workflows/a.py',
        ...parseSourceFile('# @@@SNIPSTART python-a\none()\ntwo()\nthree()\nfour()\n# @@@SNIPEND\nfive()\nsix()\nseven()\n'),
      },
      { path: 'go-sandbox/a.go', ...parseSourceFile('// @@@SNIPSTART go-a\none()\n// @@@SNIPEND\n') },
    ],
  };

  it('matches a whole snippet, ignoring indentation', () => {
    assert.deepStrictEqual(findInExamples(['one()', 'two()', 'three()', 'four()'], 'python', examples), {
      status: 'snippet',
      id: 'python-a',
      exact: true,
      file: 'python-sandbox/workflows/a.py',
    });
  });

  it('matches part of a snippet', () => {
    const match = findInExamples(['two()', 'three()', 'four()'], 'python', examples);
    assert.strictEqual(match.status, 'snippet');
    assert.strictEqual(match.exact, false);
  });

  it('reports code that is in a file but outside any snippet', () => {
    assert.deepStrictEqual(findInExamples(['five()', 'six()', 'seven()'], 'python', examples), {
      status: 'unmarked',
      file: 'python-sandbox/workflows/a.py',
    });
  });

  it("doesn't partly match a short block", () => {
    assert.deepStrictEqual(findInExamples(['two()', 'three()'], 'python', examples), { status: 'missing' });
  });

  it("only searches the block's own sandbox", () => {
    assert.deepStrictEqual(findInExamples(['one()'], 'python', examples), { status: 'missing' });
    assert.strictEqual(findInExamples(['one()'], 'go', examples).id, 'go-a');
  });
});

describe('unsyncedBlocks', () => {
  it('returns every hand-written SDK block and marks the ones the base did not have', () => {
    const blocks = unsyncedBlocks([
      { path: 'docs/a.mdx', base: fence('python', 'old()'), head: fence('python', 'old()') + fence('python', 'new()') },
    ]);
    assert.deepStrictEqual(
      blocks.map((block) => [block.file, block.line, block.language, block.added]),
      [
        ['docs/a.mdx', 2, 'python', false],
        ['docs/a.mdx', 5, 'python', true],
      ]
    );
  });

  it('counts an edited block as added', () => {
    const [block] = unsyncedBlocks([{ path: 'docs/a.mdx', base: fence('go', 'a()'), head: fence('go', 'b()') }]);
    assert.strictEqual(block.added, true);
  });

  it("doesn't count a block that moved between changed pages or was only reindented as added", () => {
    const blocks = unsyncedBlocks([
      { path: 'docs/a.mdx', base: fence('ts', 'moved();'), head: '' },
      { path: 'docs/b.mdx', base: null, head: fence('typescript', '    moved();') },
    ]);
    assert.deepStrictEqual(blocks.map((block) => block.added), [false]);
  });

  it('skips synced blocks, non-SDK languages, and empty blocks', () => {
    const source = [
      '<!--SNIPSTART python-a-->',
      fence('python', 'synced()'),
      '<!--SNIPEND-->',
      '{/* SNIPSTART go-a */}',
      fence('go', 'synced()'),
      '{/* SNIPEND */}',
      fence('bash', 'temporal server start-dev'),
      fence('yaml', 'a: b'),
      fence('java', '\n'),
    ].join('\n');
    assert.deepStrictEqual(unsyncedBlocks([{ path: 'docs/a.mdx', base: null, head: source }]), []);
  });

  it('includes code written into a <CodeSnippet>', () => {
    const source = '<CodeSnippet language="go">{`fmt.Println("hi")`}</CodeSnippet>\n';
    const [block] = unsyncedBlocks([{ path: 'docs/a.mdx', base: null, head: source }]);
    assert.strictEqual(block.language, 'go');
    assert.strictEqual(block.component, 'CodeSnippet');
  });
});

describe('pageFolder', () => {
  it('drops docs/develop/<sdk>/ and index', () => {
    assert.strictEqual(pageFolder('docs/develop/python/workflows/message-passing.mdx'), 'workflows/message-passing');
    assert.strictEqual(pageFolder('docs/develop/go/nexus/index.mdx'), 'nexus');
  });

  it('keeps the path under docs/ for other sections', () => {
    assert.strictEqual(pageFolder('docs/guides/rate-limit-downstream-apis.mdx'), 'guides/rate-limit-downstream-apis');
  });
});

describe('planFiles', () => {
  const block = (file, language, lang = language) => ({ file, language, lang });

  it('numbers blocks per page and language and skips IDs in use', () => {
    const planned = planFiles(
      [
        block('docs/develop/python/workflows/timers.mdx', 'python'),
        block('docs/develop/python/workflows/timers.mdx', 'python'),
        block('docs/develop/typescript/workflows/timers.mdx', 'typescript', 'tsx'),
      ],
      ['python-workflows-timers-1']
    );
    assert.deepStrictEqual(
      planned.map(({ id, path }) => [id, path]),
      [
        ['python-workflows-timers-2', 'python-sandbox/workflows/timers/snippet_2.py'],
        ['python-workflows-timers-3', 'python-sandbox/workflows/timers/snippet_3.py'],
        ['typescript-workflows-timers-1', 'typescript-sandbox/workflows/timers/snippet-1.tsx'],
      ]
    );
  });

  it('uses class-style file names for Java and .NET', () => {
    const [java, dotnet] = planFiles([block('docs/develop/java/a.mdx', 'java'), block('docs/develop/dotnet/a.mdx', 'dotnet', 'csharp')], []);
    assert.strictEqual(java.path, 'java-sandbox/a/Snippet1.java');
    assert.strictEqual(dotnet.path, 'dotnet-sandbox/a/Snippet1.cs');
  });
});

describe('fileContents', () => {
  const base = { file: 'docs/a.mdx', line: 3, id: 'x-1' };

  it('wraps the code in markers with the language comment', () => {
    const text = fileContents({ ...base, language: 'python', code: 'a()\n' }, 12);
    assert.match(text, /^# Copied from documentation PR #12 \(docs\/a\.mdx:3\)/);
    assert.match(text, /\n# @@@SNIPSTART x-1\na\(\)\n# @@@SNIPEND\n$/);
  });

  it('puts PHP markers inside a PHP tag', () => {
    assert.match(fileContents({ ...base, language: 'php', code: 'f();' }), /^<\?php\n[\s\S]*\/\/ @@@SNIPSTART x-1\nf\(\);\n\/\/ @@@SNIPEND\n$/);
    assert.strictEqual(
      fileContents({ ...base, language: 'php', code: '<?php\nf();' }),
      '<?php // @@@SNIPSTART x-1 ?>\n<?php\nf();\n// @@@SNIPEND\n'
    );
  });
});

describe('renderMarkdown', () => {
  const report = {
    repo: 'temporalio/documentation',
    sha: 'abc',
    blocks: [
      { file: 'docs/a.mdx', line: 1, match: { status: 'snippet', id: 'py-a', exact: true, file: 'python-sandbox/a.py' } },
      { file: 'docs/a.mdx', line: 9, match: { status: 'unmarked', file: 'python-sandbox/b.py' } },
      { file: 'docs/a.mdx', line: 20, match: { status: 'missing' }, target: { id: 'python-a-1', path: 'python-sandbox/a/snippet_1.py' } },
      { file: 'docs/a.mdx', line: 30, match: { status: 'missing' } },
    ],
  };

  it('lists each kind of finding', () => {
    const text = renderMarkdown(report, { examplesPr: 'https://example.test/pull/1' });
    assert.match(text, /have 4 SDK code blocks/);
    assert.match(text, /`py-a` in `python-sandbox\/a\.py`/);
    assert.match(text, /without markers[\s\S]*python-sandbox\/b\.py/);
    assert.match(text, /draft pull request https:\/\/example\.test\/pull\/1 adds this code/);
    assert.match(text, /\[docs\/a\.mdx:20\]\(https:\/\/github\.com\/temporalio\/documentation\/blob\/abc\/docs\/a\.mdx#L20\)/);
  });

  it('lists code the page already had apart from the examples pull request', () => {
    const text = renderMarkdown(report, { examplesPr: 'https://example.test/pull/1' });
    const [, existing] = text.split('#### Already on the page');
    assert.match(existing, /docs\/a\.mdx:30/);
    assert.doesNotMatch(existing, /docs\/a\.mdx:20/);
  });

  it('says when the examples pull request was left alone', () => {
    assert.match(renderMarkdown(report, { examplesPr: 'u', examplesPrStatus: 'kept' }), /didn't overwrite it/);
  });

  it('says when no pull request could be opened', () => {
    assert.match(renderMarkdown(report), /couldn't open a pull request/);
  });

  it('reports when there is nothing to sync', () => {
    assert.match(renderMarkdown({ blocks: [] }), /don't have SDK code outside Snipsync markers/);
  });
});

describe('renderExamplesPr', () => {
  it('links the docs pull request and lists each missing block', () => {
    const text = renderExamplesPr({
      repo: 'temporalio/documentation',
      pr: '7',
      sha: 'abc',
      blocks: [
        { file: 'docs/a.mdx', line: 4, match: { status: 'missing' }, target: { id: 'go-a-1', path: 'go-sandbox/a/snippet_1.go' } },
        { file: 'docs/a.mdx', line: 9, match: { status: 'missing' } },
      ],
    });
    assert.match(text, /^Companion to https:\/\/github\.com\/temporalio\/documentation\/pull\/7/);
    assert.match(text, /\| `go-a-1` \| `go-sandbox\/a\/snippet_1\.go` \|/);
    assert.doesNotMatch(text, /docs\/a\.mdx:9/);
  });
});
