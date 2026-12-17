const fs = require('fs');
const path = require('path');

// The region reference page for each provider, relative to the site root.
// <CloudRegionCount provider="aws" /> renders the count for the "aws" page.
// The LLM Markdown pipeline (scripts/component-handlers/cloud-region-count.mjs)
// uses countCloudRegions too, so the HTML and .md pages show the same number.
const REGION_FILES = {
  aws: 'docs/cloud/references/regions/awsregions.md',
  gcp: 'docs/cloud/references/regions/gcpregions.md',
  azure: 'docs/cloud/references/regions/azureregions.md',
};

// Each region on the region reference pages is an H4, such as
// "#### Central US (`centralus`)". The H3s above them group regions by
// geography ("### North America"), so they aren't counted.
const REGION_HEADING = /^####\s+/gm;

function countRegionHeadings(source) {
  return (source.match(REGION_HEADING) || []).length;
}

const resolveRegionFile = (siteDir, filePath) =>
  path.isAbsolute(filePath) ? filePath : path.join(siteDir, filePath);

// Returns the region count for each provider, such as { aws: 14, gcp: 6 }.
function countCloudRegions(siteDir, regionFiles = REGION_FILES) {
  return Object.fromEntries(
    Object.entries(regionFiles).map(([provider, filePath]) => [
      provider,
      countRegionHeadings(fs.readFileSync(resolveRegionFile(siteDir, filePath), 'utf8')),
    ])
  );
}

function cloudRegionCountsPlugin(context, options = {}) {
  const regionFiles = options.regionFiles || REGION_FILES;

  return {
    name: 'cloud-region-counts',
    getPathsToWatch() {
      return Object.values(regionFiles).map((filePath) => resolveRegionFile(context.siteDir, filePath));
    },
    async loadContent() {
      return { counts: countCloudRegions(context.siteDir, regionFiles) };
    },
    async contentLoaded({ content, actions }) {
      actions.setGlobalData(content);
    },
  };
}

module.exports = cloudRegionCountsPlugin;
module.exports.REGION_FILES = REGION_FILES;
module.exports.countRegionHeadings = countRegionHeadings;
module.exports.countCloudRegions = countCloudRegions;
