// Pure helpers for the /home-next prototype page (src/pages/home-next.tsx).
// No imports, so homeLinks.test.mjs can load this with plain Node.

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

// The page shares the search page's language filter in localStorage, a JSON
// array of SDK ids (SDK_LANGUAGE_STORAGE_KEY in
// src/theme/SearchBar/SDKLanguageFilter.tsx), so one choice applies to both.
// The page picks one SDK, so it uses the stored filter only when it names
// exactly one supported SDK.
export function readStoredLanguage(value) {
  try {
    const ids = JSON.parse(value);
    return Array.isArray(ids) && ids.length === 1 && SUPPORTED_SDK_IDS.includes(ids[0]) ? ids[0] : null;
  } catch {
    return null;
  }
}

export function languageToStoredValue(sdkId) {
  return JSON.stringify(sdkId ? [sdkId] : []);
}

// Same rule as src/pages/search.tsx and CustomSearchModal.tsx: exclude every
// other language's SDK pages, so language-neutral pages still match.
export function languageFacetFilters(sdkId, allIds = SUPPORTED_SDK_IDS) {
  if (!sdkId) return undefined;
  return allIds.filter((id) => id !== sdkId).map((id) => `sdk_language:-${id}`);
}

const DOCS_HOST = 'docs.temporal.io';

// An Algolia DocSearch hit as a result row: page title, the heading it
// matched (if deeper than the page), and an href. The index also holds pages
// from other Temporal sites (such as learn.temporal.io); those keep their
// absolute URL and are marked external.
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
  let external = false;
  try {
    const url = new URL(raw, `https://${DOCS_HOST}`);
    external = url.hostname !== DOCS_HOST;
    href = external ? url.href : url.pathname + url.hash;
  } catch {
    // Keep the raw value.
  }
  return { id: hit.objectID || raw, page, heading: heading && heading !== page ? heading : '', href, external };
}
