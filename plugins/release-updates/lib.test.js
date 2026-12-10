const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { parseFeatureReleaseTypes } = require('../../bin/report-callouts');
const { registryEntries, pickPrimaryPage, buildUpdates, stageChangeDate } = require('./lib');

test('stageChangeDate skips reformats and ignored commits', () => {
  const commits = [
    { sha: 'aaa111', date: '2026-12-01T00:00:00Z' }, // reformat: stage already publicPreview before it
    { sha: 'bbb222', date: '2026-11-20T00:00:00Z' }, // listed in .lastmod-ignore-revs
    { sha: 'ccc333', date: '2026-11-19T00:00:00Z' }, // moved prerelease -> publicPreview
    { sha: 'ddd444', date: '2026-10-01T00:00:00Z' }, // added as prerelease
  ];
  const before = { aaa111: 'publicPreview', bbb222: 'prerelease', ccc333: 'prerelease', ddd444: undefined };
  const stageBefore = (sha) => before[sha];
  assert.equal(
    stageChangeDate({ commits, stage: 'publicPreview', stageBefore, ignoreRevs: new Set(['bbb2']) }),
    '2026-11-19T00:00:00Z'
  );
  assert.equal(stageChangeDate({ commits, stage: 'publicPreview', stageBefore }), '2026-11-20T00:00:00Z');
  assert.equal(stageChangeDate({ commits: [commits[0]], stage: 'publicPreview', stageBefore }), null);
});

test('registryEntries keeps order and skips unknown stages', () => {
  assert.deepEqual(registryEntries({ a: 'prerelease', b: 'generalAvailability', c: 'publicPreview' }), [
    { feature: 'a', stage: 'prerelease' },
    { feature: 'c', stage: 'publicPreview' },
  ]);
});

test('the text fallback reads the real registry the same as importing it', async () => {
  const file = path.join(__dirname, '../../src/constants/featureReleaseTypes.js');
  const { FEATURE_RELEASE_TYPES } = await import(pathToFileURL(file).href);
  const imported = registryEntries(FEATURE_RELEASE_TYPES);
  assert.ok(imported.length > 0);
  assert.deepEqual(registryEntries(parseFeatureReleaseTypes(fs.readFileSync(file, 'utf8'))), imported);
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
  const [withUrl] = buildUpdates({
    registry,
    pagesByFeature,
    overrides: { azure: { page: 'evaluate/cloud/regions.mdx', url: '/regions#azure' } },
  });
  assert.equal(withUrl.url, '/regions#azure');
  assert.equal(withPage.title, 'Temporal Cloud on Azure');
  assert.equal(withPage.description, 'Regions desc');

  // An override naming a page that no longer tags the feature falls back to the heuristic.
  const [fallback] = buildUpdates({ registry, pagesByFeature, overrides: { azure: { page: 'gone.mdx' } } });
  assert.equal(fallback.url, '/conn');
});
