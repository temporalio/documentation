import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  SUPPORTED_SDK_IDS,
  sdkLinks,
  readStoredLanguage,
  languageFacetFilters,
  hitToResult,
} from '../src/components/HomeNext/links.js';

// sdks.js imports react-icons, so read its ids as text instead of importing it.
const sdkSource = fs.readFileSync(new URL('../src/constants/sdks.js', import.meta.url), 'utf8');
const SITE_SDK_IDS = [...sdkSource.matchAll(/\{\s*id:\s*'([a-z]+)'/g)].map((m) => m[1]);

describe('home-next links', () => {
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

  it('ignores stored languages that are no longer supported', () => {
    assert.equal(readStoredLanguage('go'), 'go');
    assert.equal(readStoredLanguage('cobol'), null);
    assert.equal(readStoredLanguage(null), null);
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
      }
    );
    assert.equal(hitToResult({ objectID: 'x2', url: '/workflows', hierarchy: { lvl1: 'Workflows' } }).heading, '');
  });
});
