// Single source of truth for the Algolia app/index used by both the search
// UI (docusaurus.config.js theme config) and the client-side search-insights
// setup (src/theme/SearchBar/algoliaInsights.ts, src/pages/search.tsx).
module.exports = {
  ALGOLIA_APP_ID: 'T5D6KNJCQS',
  ALGOLIA_SEARCH_API_KEY: '4a2fa646f476d7756a7cdc599b625bec',
  ALGOLIA_INDEX_NAME: 'temporal',
  ALGOLIA_SDK_REFERENCE_INDEX_NAME: 'temporal-sdk-reference',
};
