import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  SUPPORTED_SDK_IDS,
  sdkLinks,
  readStoredLanguage,
  languageToStoredValue,
  languageFacetFilters,
  hitToResult,
} from './homeLinks.js';

// sdks.js imports react-icons, so read its ids as text instead of importing it.
const sdkSource = fs.readFileSync(new URL('../constants/sdks.js', import.meta.url), 'utf8');
const SITE_SDK_IDS = [...sdkSource.matchAll(/\{\s*id:\s*'([a-z]+)'/g)].map((m) => m[1]);

describe('homeLinks', () => {
  it('covers every SDK in src/constants/sdks.js', () => {
    assert.ok(SITE_SDK_IDS.length > 0);
    assert.deepStrictEqual([...SUPPORTED_SDK_IDS].sort(), [...SITE_SDK_IDS].sort());
  });

  it('builds SDK links, with neutral fallbacks when no SDK is chosen', () => {
    assert.deepStrictEqual(sdkLinks('python'), {
      quickstart: '/develop/python/set-up-your-local-python',
      guide: '/develop/python',
      timeouts: '/develop/python/activities/timeouts',
    });
    assert.equal(sdkLinks('ruby').quickstart, '/develop/ruby/set-up-local-ruby');
    assert.equal(sdkLinks('rust').quickstart, '/develop/rust/quickstart');
    assert.deepStrictEqual(sdkLinks(null), {
      quickstart: '/quickstarts',
      guide: '/develop',
      timeouts: '/encyclopedia/detecting-activity-failures',
    });
  });

  // The server render has no language chosen, so the build's broken-link
  // check only sees the neutral links. Check every SDK's links here instead.
  it('points every SDK link at a page the docs build', () => {
    const require = createRequire(import.meta.url);
    const { walkDir, resolveUrlPath } = require('../../plugins/shared/docsRouting.js');
    const docsDir = path.resolve(new URL('../../docs', import.meta.url).pathname);
    const routes = new Set();
    for (const filePath of walkDir(docsDir)) {
      // Only `id` and `slug` matter for the route, and both are single-line values.
      const head = fs.readFileSync(filePath, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
      const frontmatter = {};
      for (const key of ['id', 'slug']) {
        const value = head?.[1].match(new RegExp(`^${key}:\\s*['"]?([^'"\\n]+?)['"]?\\s*$`, 'm'));
        if (value) frontmatter[key] = value[1];
      }
      const urlPath = resolveUrlPath(docsDir, filePath, frontmatter, '/');
      routes.add(urlPath === 'index' ? '/' : `/${urlPath}`);
    }
    for (const id of [...SUPPORTED_SDK_IDS, null]) {
      for (const href of Object.values(sdkLinks(id))) assert.ok(routes.has(href), `${id}: ${href} is not a docs page`);
    }
  });

  it('reads the shared search filter only when it names exactly one supported SDK', () => {
    assert.equal(readStoredLanguage('["go"]'), 'go');
    assert.equal(readStoredLanguage('["go","java"]'), null);
    assert.equal(readStoredLanguage('["cobol"]'), null);
    assert.equal(readStoredLanguage('[]'), null);
    assert.equal(readStoredLanguage(null), null);
    assert.equal(readStoredLanguage('not json'), null);
  });

  it('stores a choice in the same format the search filter uses', () => {
    assert.equal(languageToStoredValue('python'), '["python"]');
    assert.equal(languageToStoredValue(null), '[]');
    assert.equal(readStoredLanguage(languageToStoredValue('rust')), 'rust');
  });

  it('excludes the other languages in search, like the search page does', () => {
    assert.equal(languageFacetFilters(null), undefined);
    const filters = languageFacetFilters('go', ['go', 'java', 'python']);
    assert.deepStrictEqual(filters, ['sdk_language:-java', 'sdk_language:-python']);
  });

  it('turns a DocSearch hit into a same-site result', () => {
    assert.deepStrictEqual(
      hitToResult({
        objectID: 'x1',
        url: 'https://docs.temporal.io/develop/python/activities/timeouts#set-activity-timeouts',
        hierarchy: { lvl0: 'Develop', lvl1: 'Activity Timeouts', lvl2: 'Set Activity timeouts', lvl3: null },
      }),
      {
        id: 'x1',
        page: 'Activity Timeouts',
        heading: 'Set Activity timeouts',
        href: '/develop/python/activities/timeouts#set-activity-timeouts',
        external: false,
      }
    );
    assert.equal(hitToResult({ objectID: 'x2', url: '/workflows', hierarchy: { lvl1: 'Workflows' } }).heading, '');
  });

  it('keeps results from other Temporal sites as absolute links', () => {
    const result = hitToResult({
      objectID: 'x3',
      url: 'https://learn.temporal.io/courses/temporal_101/',
      hierarchy: { lvl1: 'Temporal 101' },
    });
    assert.equal(result.href, 'https://learn.temporal.io/courses/temporal_101/');
    assert.equal(result.external, true);
  });
});
