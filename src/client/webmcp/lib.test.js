const { describe, it } = require('node:test');
const assert = require('node:assert');

const {
  findSdk,
  resolvePagePath,
  buildFeedbackBody,
  selectSdkTabs,
  describeSdkSelection,
} = require('./lib');

// Same shape as src/constants/sdks.js, which imports React icons and can't load under node --test.
const SDKS = [
  { id: 'go', label: 'Go', tabKey: 'go' },
  { id: 'java', label: 'Java', tabKey: 'java' },
  { id: 'dotnet', label: '.NET', tabKey: 'dotnet' },
  { id: 'php', label: 'PHP', tabKey: 'php' },
  { id: 'python', label: 'Python', tabKey: 'py' },
  { id: 'ruby', label: 'Ruby', tabKey: 'rb' },
  { id: 'rust', label: 'Rust', tabKey: 'rs' },
  { id: 'typescript', label: 'TypeScript', tabKey: 'ts' },
];
const sdk = (id) => SDKS.find((s) => s.id === id);

describe('findSdk', () => {
  it('matches an id, tab key, label, or alias in any case', () => {
    assert.strictEqual(findSdk('python', SDKS), sdk('python'));
    assert.strictEqual(findSdk('py', SDKS), sdk('python'));
    assert.strictEqual(findSdk(' TypeScript ', SDKS), sdk('typescript'));
    assert.strictEqual(findSdk('.NET', SDKS), sdk('dotnet'));
    assert.strictEqual(findSdk('C#', SDKS), sdk('dotnet'));
    assert.strictEqual(findSdk('golang', SDKS), sdk('go'));
  });

  it('returns null for anything else', () => {
    assert.strictEqual(findSdk('Temporal CLI', SDKS), null);
    assert.strictEqual(findSdk('', SDKS), null);
    assert.strictEqual(findSdk(undefined, SDKS), null);
  });
});

describe('resolvePagePath', () => {
  it('uses the current page when no path is given', () => {
    assert.deepStrictEqual(resolvePagePath(undefined, '/develop/python/'), { path: '/develop/python' });
    assert.deepStrictEqual(resolvePagePath('  ', '/'), { path: '/' });
  });

  it('strips query, fragment, .md, and trailing slash from a path', () => {
    assert.deepStrictEqual(resolvePagePath('/workflows.md', '/'), { path: '/workflows' });
    assert.deepStrictEqual(resolvePagePath('workflows?language=py#top', '/'), { path: '/workflows' });
    assert.deepStrictEqual(resolvePagePath('/index.md', '/x'), { path: '/' });
  });

  it('accepts docs.temporal.io URLs and rejects other hosts', () => {
    assert.deepStrictEqual(resolvePagePath('https://docs.temporal.io/cli/workflow#start', '/'), {
      path: '/cli/workflow',
    });
    assert.ok(resolvePagePath('https://example.com/workflows', '/').error);
    assert.ok(resolvePagePath('https://', '/').error);
  });
});

describe('buildFeedbackBody', () => {
  it('keeps non-empty fields, trims them, and adds src', () => {
    const body = buildFeedbackBody(
      { title: ' Wrong flag ', message: 'The page says --foo but the CLI wants --bar.', context: '', extra: 'x' },
      'https://docs.temporal.io/cli/workflow',
    );
    assert.deepStrictEqual(body, {
      title: 'Wrong flag',
      message: 'The page says --foo but the CLI wants --bar.',
      page_url: 'https://docs.temporal.io/cli/workflow',
      src: 'webmcp',
    });
  });

  it('prefers the page_url the agent passed', () => {
    const body = buildFeedbackBody({ title: 't', message: 'm', page_url: '/workflows' }, 'https://docs.temporal.io/');
    assert.strictEqual(body.page_url, '/workflows');
  });
});

describe('selectSdkTabs', () => {
  const group = (labels, selectedLabel, clicks) =>
    labels.map((label) => ({ label, selected: label === selectedLabel, select: () => clicks.push(label) }));

  it('selects the SDK in every group that has it and reports what the page offers', () => {
    const clicks = [];
    const tablists = [
      group(['Go', 'Java', 'Python', 'TypeScript'], 'Go', clicks),
      group(['Python', 'TypeScript'], 'Python', clicks),
      group(['macOS', 'Linux', 'Windows'], 'macOS', clicks),
      group(['Go', '.NET'], 'Go', clicks),
    ];
    const result = selectSdkTabs(tablists, sdk('python'), SDKS);
    assert.deepStrictEqual(clicks, ['Python']);
    assert.deepStrictEqual(result, {
      switched: 1,
      alreadySelected: 1,
      available: ['Go', 'Java', '.NET', 'Python', 'TypeScript'],
    });
    assert.strictEqual(
      describeSdkSelection(result, sdk('python')),
      'Switched 1 tab group to Python. 1 tab group already showed Python.',
    );
  });

  it('says which SDKs the page has when the one asked for is missing', () => {
    const result = selectSdkTabs([group(['Go', 'Java'], 'Go', [])], sdk('rust'), SDKS);
    assert.strictEqual(describeSdkSelection(result, sdk('rust')), 'This page has no Rust tabs. It has tabs for Go, Java.');
  });

  it('says when the page has no SDK tabs', () => {
    const result = selectSdkTabs([group(['tcld', 'Temporal CLI'], 'tcld', [])], sdk('go'), SDKS);
    assert.strictEqual(describeSdkSelection(result, sdk('go')), 'This page has no SDK language tabs.');
  });
});
