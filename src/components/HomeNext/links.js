// Pure helpers for the /home-next prototype page (src/pages/home-next.tsx).
// No imports, so tests/home-next-links.test.mjs can load this with plain Node.

// localStorage key for the reader's chosen SDK on /home-next.
export const HOME_LANGUAGE_STORAGE_KEY = 'temporal-docs-home-language';

// The setup page for each SDK. Most follow /develop/<id>/set-up-your-local-<id>;
// Ruby and Rust don't, so every SDK is listed rather than derived.
const QUICKSTART_PATHS = {
  go: '/develop/go/set-up-your-local-go',
  java: '/develop/java/set-up-your-local-java',
  dotnet: '/develop/dotnet/set-up-your-local-dotnet',
  php: '/develop/php/set-up-your-local-php',
  python: '/develop/python/set-up-your-local-python',
  ruby: '/develop/ruby/set-up-local-ruby',
  rust: '/develop/rust/quickstart',
  typescript: '/develop/typescript/set-up-your-local-typescript',
};

export const SUPPORTED_SDK_IDS = Object.keys(QUICKSTART_PATHS);

// Links on the page that change with the chosen SDK. With no SDK chosen they
// point at the language-neutral pages.
export function sdkLinks(sdkId) {
  if (!QUICKSTART_PATHS[sdkId]) {
    return { quickstart: '/quickstarts', guide: '/develop', timeouts: '/encyclopedia/detecting-activity-failures' };
  }
  return {
    quickstart: QUICKSTART_PATHS[sdkId],
    guide: `/develop/${sdkId}`,
    timeouts: `/develop/${sdkId}/activities/timeouts`,
  };
}

// A stored value is used only if it's still a supported SDK id.
export function readStoredLanguage(value) {
  return SUPPORTED_SDK_IDS.includes(value) ? value : null;
}

// Same rule as the search page and modal: exclude every other language's
// SDK pages, so language-neutral pages still match.
export function languageFacetFilters(sdkId, allIds = SUPPORTED_SDK_IDS) {
  if (!sdkId) return undefined;
  return allIds.filter((id) => id !== sdkId).map((id) => `sdk_language:-${id}`);
}

// An Algolia DocSearch hit as a result row: page title, the heading it
// matched (if deeper than the page), and a same-site href.
export function hitToResult(hit) {
  const hierarchy = hit.hierarchy || {};
  const page = hierarchy.lvl1 || hierarchy.lvl0 || '';
  let heading = '';
  for (const level of ['lvl6', 'lvl5', 'lvl4', 'lvl3', 'lvl2']) {
    if (hierarchy[level]) {
      heading = hierarchy[level];
      break;
    }
  }
  const raw = hit.url || hit.objectID || '';
  let href = raw;
  try {
    const url = new URL(raw, 'https://docs.temporal.io');
    href = url.pathname + url.hash;
  } catch {
    // Keep the raw value.
  }
  return { id: hit.objectID || raw, page, heading: heading && heading !== page ? heading : '', href };
}
