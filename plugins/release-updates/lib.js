// Pure helpers for the release-updates plugin. Kept free of dependencies so
// lib.test.js runs with plain `node --test`.

const STAGE_KEYS = ['publicPreview', 'prerelease'];

// src/constants/featureReleaseTypes.js is an ES module, and this plugin is
// CommonJS, so read the registry as text: one `key: "stage",` entry per line.
// Returns entries in file order.
function parseFeatureRegistry(source) {
  const entries = [];
  const pattern = /^\s*([A-Za-z0-9_]+)\s*:\s*["']([A-Za-z]+)["']\s*,?\s*$/gm;
  let match;
  while ((match = pattern.exec(source))) {
    const [, feature, stage] = match;
    if (STAGE_KEYS.includes(stage)) entries.push({ feature, stage });
  }
  return entries;
}

// Feature names a page passes to <ReleaseNoteHeader featureName="...">. Code
// fences are stripped first so an example in a code block doesn't count.
function findFeatureNames(source) {
  const withoutFences = source.replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '');
  const names = new Set();
  const pattern = /<ReleaseNoteHeader\b[^>]*?\bfeatureName\s*=\s*["']([A-Za-z0-9_]+)["']/g;
  let match;
  while ((match = pattern.exec(withoutFences))) names.add(match[1]);
  return [...names];
}

// When several pages tag the same feature, the card links to the one that
// explains the feature, not to one SDK's how-to. Lower rank wins.
const SECTION_RANK = ['encyclopedia', 'cloud', 'cli', 'production-deployment', 'evaluate'];

function pageRank(relPath) {
  const top = relPath.split('/')[0];
  const index = SECTION_RANK.indexOf(top);
  if (index !== -1) return index;
  if (top === 'develop') return SECTION_RANK.length + 1;
  return SECTION_RANK.length;
}

// pages: [{ relPath, url, title, description }]
function pickPrimaryPage(pages) {
  return [...pages].sort((a, b) => {
    const rank = pageRank(a.relPath) - pageRank(b.relPath);
    if (rank) return rank;
    const depth = a.relPath.split('/').length - b.relPath.split('/').length;
    if (depth) return depth;
    return a.relPath.localeCompare(b.relPath);
  })[0];
}

// registry: parseFeatureRegistry() output
// pagesByFeature: { [feature]: pages[] }
// addedAt: { [feature]: ISO date string | null }, when the feature entered the registry
// overrides: { [feature]: { page?: relPath, title?, description? } }, for a
//   feature whose tagged pages don't name it well on their own
// Newest first; features with no date keep registry order after the dated ones.
function buildUpdates({ registry, pagesByFeature, addedAt = {}, overrides = {}, limit = 3 }) {
  const updates = [];
  registry.forEach(({ feature, stage }, order) => {
    const pages = pagesByFeature[feature] || [];
    if (!pages.length) return;
    const override = overrides[feature] || {};
    const page = pages.find((p) => p.relPath === override.page) || pickPrimaryPage(pages);
    const time = Date.parse(addedAt[feature] || '');
    updates.push({
      feature,
      stage,
      title: override.title || page.title,
      description: override.description || page.description,
      url: page.url,
      addedAt: Number.isNaN(time) ? null : new Date(time).toISOString(),
      time,
      order,
    });
  });
  updates.sort((a, b) => {
    const aDated = !Number.isNaN(a.time);
    const bDated = !Number.isNaN(b.time);
    if (aDated && bDated && a.time !== b.time) return b.time - a.time;
    if (aDated !== bDated) return aDated ? -1 : 1;
    return a.order - b.order;
  });
  return updates.slice(0, limit).map(({ order, time, ...rest }) => rest);
}

module.exports = { parseFeatureRegistry, findFeatureNames, pickPrimaryPage, buildUpdates };
