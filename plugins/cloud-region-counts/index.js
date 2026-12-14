const fs = require('fs');
const path = require('path');

// Each region on the region reference pages is an H4, such as
// "#### Central US (`centralus`)". The H3s above them group regions by
// geography ("### North America"), so they aren't counted.
const REGION_HEADING = /^####\s+/gm;

function countRegionHeadings(source) {
  return (source.match(REGION_HEADING) || []).length;
}

function cloudRegionCountsPlugin(context, options = {}) {
  const regionFiles = options.regionFiles || {};

  const resolveRegionFile = (filePath) =>
    path.isAbsolute(filePath) ? filePath : path.join(context.siteDir, filePath);

  const countRegions = (filePath) => countRegionHeadings(fs.readFileSync(filePath, 'utf8'));

  const resolvedRegionFiles = Object.fromEntries(
    Object.entries(regionFiles).map(([provider, filePath]) => [
      provider,
      resolveRegionFile(filePath),
    ])
  );

  return {
    name: 'cloud-region-counts',
    getPathsToWatch() {
      return Object.values(resolvedRegionFiles);
    },
    async loadContent() {
      const counts = Object.fromEntries(
        Object.entries(resolvedRegionFiles).map(([provider, filePath]) => [
          provider,
          countRegions(filePath),
        ])
      );

      return { counts };
    },
    async contentLoaded({ content, actions }) {
      actions.setGlobalData(content);
    },
  };
}

module.exports = cloudRegionCountsPlugin;
module.exports.countRegionHeadings = countRegionHeadings;
