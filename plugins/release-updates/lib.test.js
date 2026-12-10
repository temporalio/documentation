const test = require('node:test');
const assert = require('node:assert/strict');
const { parseFeatureRegistry, findFeatureNames, pickPrimaryPage, buildUpdates } = require('./lib');

test('parseFeatureRegistry reads known stages in file order', () => {
  const source = `// comment
export const FEATURE_RELEASE_TYPES = {
  azure: "publicPreview",
  payloadEncryptionValidation: 'prerelease',
  oldThing: "generalAvailability",
};`;
  assert.deepEqual(parseFeatureRegistry(source), [
    { feature: 'azure', stage: 'publicPreview' },
    { feature: 'payloadEncryptionValidation', stage: 'prerelease' },
  ]);
});

test('parseFeatureRegistry reads the real registry', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const source = fs.readFileSync(path.join(__dirname, '../../src/constants/featureReleaseTypes.js'), 'utf8');
  const entries = parseFeatureRegistry(source);
  assert.ok(entries.length > 0);
  for (const { stage } of entries) assert.ok(['publicPreview', 'prerelease'].includes(stage));
});

test('findFeatureNames handles attribute order, line breaks and code fences', () => {
  const source = `
<ReleaseNoteHeader featureName="externalStorage" />
<ReleaseNoteHeader
  languages={["go", "python"]}
  featureName='workflowStreams'
>
Body
</ReleaseNoteHeader>
<ReleaseNoteHeader type="prerelease" />

\`\`\`mdx
<ReleaseNoteHeader featureName="inACodeBlock" />
\`\`\`
`;
  assert.deepEqual(findFeatureNames(source).sort(), ['externalStorage', 'workflowStreams']);
});

test('pickPrimaryPage prefers concept pages over SDK how-tos, then shallower paths', () => {
  const pages = [
    { relPath: 'develop/python/best-practices/data-handling/external-storage.mdx', url: '/a' },
    { relPath: 'encyclopedia/data-conversion/external-storage.mdx', url: '/b' },
    { relPath: 'troubleshooting/x.mdx', url: '/c' },
  ];
  assert.equal(pickPrimaryPage(pages).url, '/b');
  const deepOrShallow = [
    { relPath: 'cloud/a/b/deep.mdx', url: '/deep' },
    { relPath: 'cloud/shallow.mdx', url: '/shallow' },
  ];
  assert.equal(pickPrimaryPage(deepOrShallow).url, '/shallow');
  const sdkOrOther = [
    { relPath: 'develop/go/x.mdx', url: '/go' },
    { relPath: 'troubleshooting/x.mdx', url: '/ts' },
  ];
  assert.equal(pickPrimaryPage(sdkOrOther).url, '/ts');
});

test('buildUpdates orders newest first, puts undated last in registry order, and limits', () => {
  const registry = [
    { feature: 'a', stage: 'publicPreview' },
    { feature: 'b', stage: 'publicPreview' },
    { feature: 'c', stage: 'prerelease' },
    { feature: 'd', stage: 'publicPreview' },
    { feature: 'noPages', stage: 'publicPreview' },
  ];
  const page = (name) => [
    { relPath: `encyclopedia/${name}.mdx`, url: `/${name}`, title: name, description: `${name} desc` },
  ];
  const pagesByFeature = { a: page('a'), b: page('b'), c: page('c'), d: page('d') };
  const addedAt = { b: '2026-10-01T00:00:00Z', c: '2026-11-01T00:00:00Z' };

  const updates = buildUpdates({ registry, pagesByFeature, addedAt, limit: 3 });
  assert.deepEqual(
    updates.map((u) => u.feature),
    ['c', 'b', 'a']
  );
  assert.deepEqual(updates[0], {
    feature: 'c',
    stage: 'prerelease',
    title: 'c',
    description: 'c desc',
    url: '/c',
    addedAt: '2026-11-01T00:00:00.000Z',
  });
  assert.equal(buildUpdates({ registry, pagesByFeature, limit: 10 }).length, 4);
});

test('buildUpdates compares dates across time zones as instants', () => {
  const registry = [
    { feature: 'west', stage: 'publicPreview' },
    { feature: 'east', stage: 'publicPreview' },
  ];
  const page = (name) => [{ relPath: `cloud/${name}.mdx`, url: `/${name}`, title: name, description: name }];
  // 10:00 in UTC-07:00 is 17:00Z, later than 11:01 in UTC-05:00 (16:01Z),
  // although the second string sorts higher as text.
  const addedAt = { west: '2026-11-17T10:00:00-07:00', east: '2026-11-17T11:01:00-05:00' };
  const updates = buildUpdates({ registry, pagesByFeature: { west: page('west'), east: page('east') }, addedAt });
  assert.deepEqual(
    updates.map((u) => [u.feature, u.addedAt]),
    [
      ['west', '2026-11-17T17:00:00.000Z'],
      ['east', '2026-11-17T16:01:00.000Z'],
    ]
  );
});

test('buildUpdates applies overrides for page, title and description', () => {
  const registry = [{ feature: 'azure', stage: 'publicPreview' }];
  const pagesByFeature = {
    azure: [
      { relPath: 'cloud/connectivity/azure-connectivity.mdx', url: '/conn', title: 'Conn', description: 'Conn desc' },
      { relPath: 'evaluate/cloud/regions.mdx', url: '/regions', title: 'Service regions', description: 'Regions desc' },
    ],
  };
  const [withPage] = buildUpdates({
    registry,
    pagesByFeature,
    overrides: { azure: { page: 'evaluate/cloud/regions.mdx', title: 'Temporal Cloud on Azure' } },
  });
  assert.equal(withPage.url, '/regions');
  assert.equal(withPage.title, 'Temporal Cloud on Azure');
  assert.equal(withPage.description, 'Regions desc');

  // An override naming a page that no longer tags the feature falls back to the heuristic.
  const [fallback] = buildUpdates({ registry, pagesByFeature, overrides: { azure: { page: 'gone.mdx' } } });
  assert.equal(fallback.url, '/conn');
});
