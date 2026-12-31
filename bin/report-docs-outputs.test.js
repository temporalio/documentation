const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
  parseFiscalYear,
  fiscalYearLabel,
  fiscalYearRange,
  fiscalQuarter,
  quarterStart,
  prNumber,
  parseLog,
  pageName,
  classifyPages,
  pageWeight,
  workflowTriggers,
  isReusableOnly,
  classifyWorkflows,
  resolveAgentSurfaces,
  countOutputs,
  formatTsv,
  parseArgs,
} = require('./report-docs-outputs.js');

describe('fiscal calendar', () => {
  it('reads FY27, fy27, 27, and 2027 as the year ending in January 2027', () => {
    for (const value of ['FY27', 'fy27', '27', '2027']) assert.strictEqual(parseFiscalYear(value), 2027);
    assert.strictEqual(fiscalYearLabel(2027), 'FY27');
    assert.throws(() => parseFiscalYear('Q27'), /fiscal year/);
  });

  it('runs a fiscal year from February 1 to January 31', () => {
    assert.deepStrictEqual(fiscalYearRange(2027), { start: '2026-02-01', end: '2027-01-31' });
  });

  it('puts each boundary date in the right quarter', () => {
    const cases = {
      '2026-01-31': [2026, 4],
      '2026-02-01': [2027, 1],
      '2026-04-30': [2027, 1],
      '2026-05-01': [2027, 2],
      '2026-07-31': [2027, 2],
      '2026-08-01': [2027, 3],
      '2026-10-31': [2027, 3],
      '2026-11-01': [2027, 4],
      '2026-12-31': [2027, 4],
      '2027-01-31': [2027, 4],
      '2027-02-01': [2028, 1],
    };
    for (const [date, [fiscalYear, quarter]] of Object.entries(cases)) {
      assert.deepStrictEqual(fiscalQuarter(date), { fiscalYear, quarter }, date);
    }
  });

  it('starts every quarter, Q4 included, in the year before the fiscal year is named for', () => {
    assert.deepStrictEqual(
      [1, 2, 3, 4].map((quarter) => quarterStart(2027, quarter)),
      ['2026-02-01', '2026-05-01', '2026-08-01', '2026-11-01']
    );
  });
});

describe('reading git', () => {
  it('finds the pull request in squash-merge and merge commit subjects', () => {
    assert.strictEqual(prNumber('Add a check (#5497)'), 5497);
    assert.strictEqual(prNumber('Revert "Add a check (#5497)" (#5500)'), 5500);
    assert.strictEqual(prNumber('Merge pull request #4100 from temporalio/branch'), 4100);
    assert.strictEqual(prNumber('Update namespaces.mdx'), null);
  });

  it('parses name-status output, including renames', () => {
    const text = [
      '\x1eaaa\t2026-07-29T10:00:00-07:00\tLenny Chen\tfeat: add cloud run (#4628)',
      '',
      'R087\tdocs/troubleshooting/serverless-workers.mdx\tdocs/troubleshooting/serverless-workers/aws-lambda.mdx',
      'A\tdocs/troubleshooting/serverless-workers/cloud-run.mdx',
      '\x1ebbb\t2026-03-24T09:00:00Z\tA Person\tDirect commit with\ta tab',
      '',
      'D\t.github/workflows/old.yml',
      '',
    ].join('\n');
    const [first, second] = parseLog(text);
    assert.strictEqual(first.date, '2026-07-29');
    assert.strictEqual(first.pr, 4628);
    assert.deepStrictEqual(first.changes, [
      {
        status: 'R',
        from: 'docs/troubleshooting/serverless-workers.mdx',
        path: 'docs/troubleshooting/serverless-workers/aws-lambda.mdx',
      },
      { status: 'A', path: 'docs/troubleshooting/serverless-workers/cloud-run.mdx' },
    ]);
    assert.strictEqual(second.subject, 'Direct commit with\ta tab');
    assert.strictEqual(second.pr, null);
    assert.deepStrictEqual(second.changes, [{ status: 'D', path: '.github/workflows/old.yml' }]);
  });
});

describe('classifyPages', () => {
  const kinds = (pages) => pages.map(({ path, kind, from }) => (from ? [path, kind, from] : [path, kind]));

  it('names an index page after its folder', () => {
    assert.strictEqual(pageName('docs/best-practices/foo.mdx'), 'foo');
    assert.strictEqual(pageName('docs/best-practices/foo/index.mdx'), 'foo');
  });

  it('marks section index pages, partials, and non-page files', () => {
    const pages = classifyPages([
      { status: 'A', path: 'docs/guides/index.mdx' },
      { status: 'A', path: 'docs/guides/_partial.mdx' },
      { status: 'A', path: 'docs/guides/assets/diagram.svg' },
      { status: 'A', path: 'docs/guides/a-guide.md' },
      { status: 'M', path: 'docs/guides/changed.mdx' },
    ]);
    assert.deepStrictEqual(kinds(pages), [
      ['docs/guides/index.mdx', 'index'],
      ['docs/guides/_partial.mdx', 'partial'],
      ['docs/guides/a-guide.md', 'new'],
    ]);
  });

  it('treats a git rename as a move', () => {
    const pages = classifyPages([
      { status: 'R', from: 'docs/guides/saga-pattern.mdx', path: 'docs/guides/recover-without-restart.mdx' },
    ]);
    assert.deepStrictEqual(kinds(pages), [
      ['docs/guides/recover-without-restart.mdx', 'moved', 'docs/guides/saga-pattern.mdx'],
    ]);
  });

  it('pairs an added page with a deleted page of the same name in the same commit', () => {
    const pages = classifyPages([
      { status: 'D', path: 'docs/production-deployment/foo.mdx' },
      { status: 'A', path: 'docs/best-practices/foo.mdx' },
      { status: 'A', path: 'docs/best-practices/bar.mdx' },
    ]);
    assert.deepStrictEqual(kinds(pages), [
      ['docs/best-practices/foo.mdx', 'moved', 'docs/production-deployment/foo.mdx'],
      ['docs/best-practices/bar.mdx', 'new'],
    ]);
  });

  it('lets foo.mdx becoming foo/index.mdx use up the deletion, so a later page of that name is new', () => {
    const pages = classifyPages([
      { status: 'D', path: 'docs/troubleshooting/serverless-workers.mdx' },
      { status: 'A', path: 'docs/troubleshooting/serverless-workers/index.mdx' },
      { status: 'A', path: 'docs/troubleshooting/elsewhere/serverless-workers.mdx' },
    ]);
    assert.deepStrictEqual(kinds(pages), [
      ['docs/troubleshooting/serverless-workers/index.mdx', 'index', 'docs/troubleshooting/serverless-workers.mdx'],
      ['docs/troubleshooting/elsewhere/serverless-workers.mdx', 'new'],
    ]);
  });
});

describe('pageWeight', () => {
  const config = { pageWeights: [{ prs: [4723, 4746], weight: 0.2 }] };

  it('uses the configured weight for listed pull requests and 1 otherwise', () => {
    assert.strictEqual(pageWeight(4746, config), 0.2);
    assert.strictEqual(pageWeight(5135, config), 1);
    assert.strictEqual(pageWeight(null, config), 1);
    assert.strictEqual(pageWeight(4746, {}), 1);
  });
});

describe('workflows', () => {
  it('reads triggers written as a string, a list, or a mapping', () => {
    assert.deepStrictEqual(workflowTriggers('on: push\n'), ['push']);
    assert.deepStrictEqual(workflowTriggers('on: [push, pull_request]\n'), ['push', 'pull_request']);
    assert.deepStrictEqual(workflowTriggers('on:\n  schedule:\n    - cron: "0 0 * * *"\n  workflow_dispatch:\n'), [
      'schedule',
      'workflow_dispatch',
    ]);
    assert.strictEqual(workflowTriggers(': not yaml: ['), null);
  });

  it('flags a workflow that only runs when another workflow calls it', () => {
    assert.strictEqual(
      isReusableOnly('on:\n  workflow_call:\n    inputs:\n      language:\n        type: string\n'),
      true
    );
    assert.strictEqual(isReusableOnly('on: workflow_call\n'), true);
    assert.strictEqual(isReusableOnly('on:\n  workflow_call:\n  workflow_dispatch:\n'), false);
    assert.strictEqual(isReusableOnly('on:\n  push:\n    branches: [main]\n'), false);
    assert.strictEqual(isReusableOnly('name: no triggers\n'), false);
  });

  it('counts added workflow files, minus excluded and reusable ones', () => {
    const files = {
      '.github/workflows/check-python-samples.yml': 'on:\n  pull_request:\n',
      '.github/workflows/check-code-samples.yml': 'on:\n  workflow_call:\n',
      '.github/workflows/warm-build-cache.yml': 'on:\n  push:\n',
      '.github/workflows/renamed.yml': 'on:\n  push:\n',
    };
    const config = { excludedWorkflows: [{ file: 'warm-build-cache.yml', note: 'Support workflow.' }] };
    const workflows = classifyWorkflows(
      [
        { status: 'A', path: '.github/workflows/check-python-samples.yml' },
        { status: 'A', path: '.github/workflows/check-code-samples.yml' },
        { status: 'A', path: '.github/workflows/warm-build-cache.yml' },
        { status: 'R', from: '.github/workflows/old.yml', path: '.github/workflows/renamed.yml' },
        { status: 'A', path: '.github/workflows/nested/not-a-workflow.yml' },
        { status: 'A', path: '.github/actions/setup/action.yml' },
      ],
      config,
      (file) => files[file]
    );
    assert.deepStrictEqual(
      workflows.map(({ file, kind }) => [file, kind]),
      [
        ['check-python-samples.yml', 'new'],
        ['check-code-samples.yml', 'reusable'],
        ['warm-build-cache.yml', 'excluded'],
      ]
    );
    assert.strictEqual(workflows[2].note, 'Support workflow.');
  });
});

describe('resolveAgentSurfaces', () => {
  it('dates an item by its first pull request to merge and lists the ones still open', () => {
    const prIndex = new Map([
      [5858, { sha: 'b', date: '2026-12-02', author: 'Duncan Mackenzie' }],
      [5857, { sha: 'a', date: '2026-12-01', author: 'Duncan Mackenzie' }],
    ]);
    const [item, pending] = resolveAgentSurfaces(
      [
        { name: 'WebMCP tools', prs: [5857, 5858, 5860] },
        { name: 'Not yet', prs: [6000] },
      ],
      prIndex
    );
    assert.strictEqual(item.date, '2026-12-01');
    assert.deepStrictEqual(item.missing, [5860]);
    assert.deepStrictEqual(item.authors, ['Duncan Mackenzie']);
    assert.strictEqual(pending.date, null);
  });
});

describe('countOutputs', () => {
  const commit = (sha, date, pr, changes, author = 'A Person') => ({
    sha,
    date,
    author,
    subject: `Change (#${pr})`,
    pr,
    changes,
  });

  const config = {
    pageWeights: [{ prs: [4746], weight: 0.2 }],
    excludedWorkflows: [{ file: 'perf-weekly.yml' }],
    agentSurfaces: [
      { name: 'Raw Markdown', prs: [4572] },
      { name: 'Last year', prs: [4000] },
    ],
  };

  const commits = [
    commit('c0', '2026-01-20', 4001, [{ status: 'A', path: 'docs/guides/last-year.mdx' }]),
    commit('c1', '2026-07-15', 4746, [
      { status: 'A', path: 'docs/design-patterns/index.mdx' },
      ...Array.from({ length: 6 }, (_, i) => ({ status: 'A', path: `docs/design-patterns/p${i}.mdx` })),
    ]),
    commit('c2', '2026-07-29', 4628, [
      {
        status: 'R',
        from: 'docs/troubleshooting/serverless-workers.mdx',
        path: 'docs/troubleshooting/serverless-workers/aws-lambda.mdx',
      },
      { status: 'A', path: 'docs/troubleshooting/serverless-workers/cloud-run.mdx' },
      { status: 'A', path: 'docs/troubleshooting/serverless-workers/index.mdx' },
    ]),
    commit('c3', '2026-08-17', 5127, [
      {
        status: 'R',
        from: 'docs/production-deployment/multi-tenant-patterns.mdx',
        path: 'docs/best-practices/multi-tenant-patterns.mdx',
      },
    ]),
    commit('c4', '2026-10-07', 5410, [
      { status: 'A', path: '.github/workflows/check-code-samples.yml' },
      { status: 'A', path: '.github/workflows/check-python-samples.yml' },
    ]),
    commit('c5', '2026-12-14', 5966, [{ status: 'A', path: '.github/workflows/perf-weekly.yml' }]),
    commit('c6', '2026-12-15', 5999, [{ status: 'A', path: '.github/workflows/after-cutoff.yml' }]),
  ];

  const prIndex = new Map([
    [4572, { sha: 'x1', date: '2026-05-20', author: 'Lenny Chen' }],
    [4000, { sha: 'x0', date: '2025-12-01', author: 'Lenny Chen' }],
  ]);

  const readFile = (sha, file) => (file.endsWith('check-code-samples.yml') ? 'on:\n  workflow_call:\n' : 'on: push\n');

  const report = countOutputs({ commits, prIndex, config, fiscalYear: 2027, through: '2026-12-14', readFile });
  const byKey = Object.fromEntries(report.outputs.map((output) => [output.key, output]));

  it('weights pages, skips index pages, and leaves out commits outside the year', () => {
    assert.deepStrictEqual(byKey.guides.quarters, [0, 1.2, 0, 0]);
    assert.deepStrictEqual(byKey.guides.counts, [0, 1, 0, 0]);
    assert.strictEqual(byKey.guides.rawTotal, 1.2);
    assert.strictEqual(byKey.guides.total, 1);
    assert.deepStrictEqual(
      byKey.guides.skipped.map((entry) => entry.reason),
      ['section index page']
    );
  });

  it('counts a move within the output once and a page moved in from another section as new', () => {
    assert.deepStrictEqual(byKey.bestPractices.counts, [0, 1, 1, 0]);
    assert.deepStrictEqual(
      byKey.bestPractices.items.map((item) => item.item),
      [
        'docs/troubleshooting/serverless-workers/cloud-run.mdx',
        'docs/best-practices/multi-tenant-patterns.mdx (moved in from docs/production-deployment/multi-tenant-patterns.mdx)',
      ]
    );
    assert.deepStrictEqual(
      byKey.bestPractices.skipped.map((entry) => entry.reason),
      ['moved from docs/troubleshooting/serverless-workers.mdx', 'section index page']
    );
  });

  it('counts curated agent surfaces that landed in the year', () => {
    assert.deepStrictEqual(byKey.agentSurfaces.counts, [0, 1, 0, 0]);
    assert.deepStrictEqual(byKey.agentSurfaces.items[0].prs, [4572]);
  });

  it('counts workflows up to the cutoff, minus reusable and excluded ones', () => {
    assert.deepStrictEqual(byKey.checks.counts, [0, 0, 1, 0]);
    assert.deepStrictEqual(
      byKey.checks.skipped.map((entry) => [entry.item, entry.reason.split(':')[0]]),
      [
        ['check-code-samples.yml', 'reusable workflow (workflow_call only)'],
        ['perf-weekly.yml', 'excluded in bin/docs-outputs.json'],
      ]
    );
  });

  it('rounds each total from the raw sum, not from the rounded cells', () => {
    const weighted = [
      commit('w1', '2026-03-01', 4746, [
        { status: 'A', path: 'docs/guides/a.mdx' },
        { status: 'A', path: 'docs/guides/b.mdx' },
      ]),
      commit('w2', '2026-06-01', 4746, [
        { status: 'A', path: 'docs/guides/c.mdx' },
        { status: 'A', path: 'docs/guides/d.mdx' },
      ]),
      commit('w3', '2026-09-01', 4746, [
        { status: 'A', path: 'docs/guides/e.mdx' },
        { status: 'A', path: 'docs/guides/f.mdx' },
      ]),
    ];
    const { outputs } = countOutputs({
      commits: weighted,
      prIndex: new Map(),
      config,
      fiscalYear: 2027,
      through: '2027-01-31',
      readFile,
    });
    // 0.4 a quarter rounds to 0, but the 1.2 total rounds to 1.
    assert.deepStrictEqual(outputs[0].counts, [0, 0, 0, 0]);
    assert.strictEqual(outputs[0].total, 1);
  });

  it('leaves quarters that have not started blank, in the table and the TSV', () => {
    const early = countOutputs({ commits, prIndex, config, fiscalYear: 2027, through: '2026-07-20', readFile });
    assert.deepStrictEqual(early.outputs[0].counts, [0, 1, null, null]);
    assert.strictEqual(formatTsv(early).split('\n')[2], '\t\t\t');
  });

  it('writes the TSV as Q1–Q4 and Total rows in the sheet column order', () => {
    assert.deepStrictEqual(formatTsv(report).split('\n'), [
      '0\t0\t0\t0',
      '1\t1\t1\t0',
      '0\t1\t0\t1',
      '0\t0\t0\t0',
      '1\t2\t1\t1',
    ]);
  });
});

describe('parseArgs', () => {
  it('reads the fiscal year, cutoff, format, and branch', () => {
    assert.deepStrictEqual(parseArgs(['FY27', '--through', '2026-12-14', '--tsv', '--branch', 'main']), {
      format: 'tsv',
      branch: 'main',
      fiscalYear: 2027,
      through: '2026-12-14',
    });
  });

  it('rejects a missing year, an impossible date, and unknown arguments', () => {
    assert.throws(() => parseArgs([]), /Usage/);
    assert.throws(() => parseArgs(['FY27', '--through', '2026-02-30']), /--through/);
    assert.throws(() => parseArgs(['FY27', '--through']), /needs a value/);
    assert.throws(() => parseArgs(['FY27', '--bogus']), /Unknown argument/);
    assert.throws(() => parseArgs(['FY27', 'FY28']), /Unexpected argument/);
  });
});
