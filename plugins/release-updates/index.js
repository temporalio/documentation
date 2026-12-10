// Publishes the newest features in Public Preview or Pre-release as global
// data, for the "Recent updates" list on the /home-next prototype page.
//
// A feature is listed when src/constants/featureReleaseTypes.js names it and
// at least one routed docs page tags it with <ReleaseNoteHeader featureName>.
// The card uses that page's title and description. Features are ordered by
// the commit that added them to the registry, which needs full git history
// (VERCEL_DEEP_CLONE=true on Vercel); without it they keep registry order.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { walkDir, resolveUrlPath } = require('../shared/docsRouting');
const { applyDefaults } = require('../shared/frontmatterDefaults');
const { parseFeatureRegistry, findFeatureNames, buildUpdates } = require('./lib');

const REGISTRY_FILE = 'src/constants/featureReleaseTypes.js';

function addedDate(siteDir, feature) {
  try {
    const log = execFileSync('git', ['log', '--format=%cI', '--reverse', `-S${feature}:`, '--', REGISTRY_FILE], {
      cwd: siteDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 10000,
    });
    return log.split('\n').find(Boolean) || null;
  } catch {
    return null;
  }
}

module.exports = function releaseUpdatesPlugin(context, options = {}) {
  const { siteDir } = context;
  const docsDir = path.join(siteDir, options.docsDir || 'docs');
  const limit = options.limit || 3;
  const overrides = options.overrides || {};

  return {
    name: 'release-updates',
    getPathsToWatch() {
      return [path.join(siteDir, REGISTRY_FILE)];
    },
    async loadContent() {
      const registry = parseFeatureRegistry(fs.readFileSync(path.join(siteDir, REGISTRY_FILE), 'utf8'));
      const wanted = new Set(registry.map(({ feature }) => feature));
      const pagesByFeature = {};

      for (const filePath of walkDir(docsDir)) {
        const source = fs.readFileSync(filePath, 'utf8');
        const features = findFeatureNames(source).filter((name) => wanted.has(name));
        if (!features.length) continue;
        const { data } = matter(source);
        const frontmatter = applyDefaults(filePath, data, { rootDir: siteDir });
        if (frontmatter.draft || frontmatter.unlisted) continue;
        if (typeof frontmatter.title !== 'string' || typeof frontmatter.description !== 'string') continue;
        const urlPath = resolveUrlPath(docsDir, filePath, frontmatter, '/');
        const page = {
          relPath: path.relative(docsDir, filePath).replace(/\\/g, '/'),
          url: urlPath === 'index' ? '/' : `/${urlPath}`,
          title: frontmatter.title.trim(),
          description: frontmatter.description.trim(),
        };
        for (const feature of features) (pagesByFeature[feature] ||= []).push(page);
      }

      const addedAt = Object.fromEntries(registry.map(({ feature }) => [feature, addedDate(siteDir, feature)]));
      return { updates: buildUpdates({ registry, pagesByFeature, addedAt, overrides, limit }) };
    },
    async contentLoaded({ content, actions }) {
      actions.setGlobalData(content);
    },
  };
};
