// Pure helpers for the release-updates plugin, kept free of installed
// dependencies so lib.test.js runs with plain `node --test`. Parsing the
// registry and finding <ReleaseNoteHeader> tags is done by
// bin/report-callouts.js (scanSource, parseFeatureReleaseTypes).

const STAGE_KEYS = ['publicPreview', 'prerelease'];

// FEATURE_RELEASE_TYPES as entries, in the registry's order. Unknown stages are skipped.
function registryEntries(types) {
  return Object.entries(types || {})
    .filter(([, stage]) => STAGE_KEYS.includes(stage))
    .map(([feature, stage]) => ({ feature, stage }));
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

// registry: registryEntries() output
// pagesByFeature: { [feature]: pages[] }
// addedAt: { [feature]: ISO date string | null }, when the feature reached its current stage
// overrides: { [feature]: { page?: relPath, url?, title?, description? } }, for
//   a feature whose tagged pages don't name it well on their own
// Newest first; features with no date keep registry order after the dated ones.
function buildUpdates({ registry, pagesByFeature, addedAt = {}, overrides = {}, limit }) {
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
      url: override.url || page.url,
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

// The date a feature reached its current stage. commits are the registry's
// commits that touched the feature's line, newest first: [{ sha, date }].
// stageBefore(sha) returns the feature's stage in that commit's parent. A
// commit counts only if the stage before it was different, so a reformat or
// re-sort of the registry doesn't reset the date. Commits listed in
// .lastmod-ignore-revs (ignoreRevs, full or abbreviated SHAs) never count.
function stageChangeDate({ commits, stage, stageBefore, ignoreRevs = new Set() }) {
  const ignored = (sha) => [...ignoreRevs].some((rev) => sha.startsWith(rev));
  for (const { sha, date } of commits) {
    if (ignored(sha)) continue;
    if (stageBefore(sha) !== stage) return date;
  }
  return null;
}

module.exports = { registryEntries, pickPrimaryPage, buildUpdates, stageChangeDate };
