/**
 * component-handlers/cloud-region-count.mjs
 *
 * Handler for <CloudRegionCount provider="aws" /> (inline, self-closing).
 * Component: src/components/elements/CloudRegionCount.js
 *
 * In the browser, CloudRegionCount renders the number of regions on one
 * provider's region reference page, which plugins/cloud-region-counts counts
 * at build time. This handler replaces the tag with a count from the same
 * countCloudRegions function, so the HTML and .md pages show the same number:
 *
 *   - **<CloudRegionCount provider="aws" /> AWS regions**  →  - **14 AWS regions**
 *
 * Without a projectRoot (a unit test) or for an unknown provider, the tag is
 * dropped with a warning rather than left in the output as raw JSX.
 */

import cloudRegionCounts from "../../plugins/cloud-region-counts/index.js";

const { countCloudRegions } = cloudRegionCounts;

const TAG_RE = /<CloudRegionCount\b([^>]*?)\/>/g;
const PROVIDER_PROP_RE = /\bprovider=(?:"([^"]*)"|'([^']*)')/;

// Counts read once per project root; the region pages don't change during a build.
const countsByRoot = new Map();

function countsFor(projectRoot, warnings, sourceFile) {
  if (!countsByRoot.has(projectRoot)) {
    try {
      countsByRoot.set(projectRoot, countCloudRegions(projectRoot));
    } catch (err) {
      warnings?.push(`[${sourceFile}] CloudRegionCount: couldn't read the region pages: ${err.message}`);
      return {};
    }
  }
  return countsByRoot.get(projectRoot);
}

/**
 * Replace each <CloudRegionCount provider="x" /> in a prose line with the
 * provider's region count.
 * @param {string} line
 * @param {{ projectRoot?: string, warnings?: string[], sourceFile?: string }} [context]
 */
export function cloudRegionCountInlineToMarkdown(line, { projectRoot, warnings, sourceFile } = {}) {
  if (!line.includes("<CloudRegionCount")) return line;
  return line.replace(TAG_RE, (_m, attrs) => {
    const match = attrs.match(PROVIDER_PROP_RE);
    const provider = match ? match[1] ?? match[2] : "";
    const count = projectRoot ? countsFor(projectRoot, warnings, sourceFile)[provider] : undefined;
    if (count === undefined) {
      warnings?.push(`[${sourceFile}] CloudRegionCount: no region count for provider "${provider}"`);
      return "";
    }
    return String(count);
  });
}
