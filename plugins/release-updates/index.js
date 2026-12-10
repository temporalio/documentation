// Publishes the newest features in Public Preview or Pre-release as global
// data, for the "Recent updates" list on the /home-next prototype page.
//
// A feature is listed when src/constants/featureReleaseTypes.js names it and
// at least one routed docs page tags it with <ReleaseNoteHeader featureName>.
// The card uses that page's title and description. Features are ordered by the
// commit that changed their stage in the registry to the current one, so a
// move from Pre-release to Public Preview counts as new, and a reformat or a
// commit in .lastmod-ignore-revs doesn't. That needs full git history
// (VERCEL_DEEP_CLONE=true on Vercel); in a shallow clone the dates would be
// wrong, so they're left out and features keep registry order.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const matter = require('gray-matter');
const { scanSource, parseFeatureReleaseTypes } = require('../../bin/report-callouts');
const { walkDir, resolveUrlPath } = require('../shared/docsRouting');
const { IGNORE_REVS_FILENAME, parseIgnoreRevs } = require('../shared/lastModified');
const { registryEntries, buildUpdates, stageChangeDate } = require('./lib');

const REGISTRY_FILE = 'src/constants/featureReleaseTypes.js';

function git(siteDir, args) {
  return execFileSync('git', args, {
    cwd: siteDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 10000,
  });
}

function hasFullHistory(siteDir) {
  try {
    return git(siteDir, ['rev-parse', '--is-shallow-repository']).trim() === 'false';
  } catch {
    return false;
  }
}

function readIgnoreRevs(siteDir) {
  const file = path.join(siteDir, IGNORE_REVS_FILENAME);
  return fs.existsSync(file) ? parseIgnoreRevs(fs.readFileSync(file, 'utf8')) : new Set();
}

// Stage of every feature in the registry as of a commit's parent.
function registryBefore(siteDir, sha, cache) {
  if (!cache.has(sha)) {
    let types = {};
    try {
      types = parseFeatureReleaseTypes(git(siteDir, ['show', `${sha}^:${REGISTRY_FILE}`]));
    } catch {
      // The file didn't exist before this commit.
    }
    cache.set(sha, types);
  }
  return cache.get(sha);
}

function stageDate(siteDir, feature, stage, ignoreRevs, cache) {
  try {
    const log = git(siteDir, [
      'log',
      '--format=%H %cI',
      `-G^[[:space:]]*["']?${feature}["']?[[:space:]]*:`,
      '--',
      REGISTRY_FILE,
    ]);
    const commits = log
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [sha, date] = line.split(' ');
        return { sha, date };
      });
    const stageBefore = (sha) => registryBefore(siteDir, sha, cache)[feature];
    return stageChangeDate({ commits, stage, stageBefore, ignoreRevs });
  } catch {
    return null;
  }
}

async function loadRegistry(siteDir) {
  const file = path.join(siteDir, REGISTRY_FILE);
  try {
    const { FEATURE_RELEASE_TYPES } = await import(pathToFileURL(file).href);
    return registryEntries(FEATURE_RELEASE_TYPES);
  } catch (error) {
    console.warn(`[release-updates] Couldn't import ${REGISTRY_FILE} (${error.message}); reading it as text.`);
    return registryEntries(parseFeatureReleaseTypes(fs.readFileSync(file, 'utf8')));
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
      return [path.join(siteDir, REGISTRY_FILE), path.join(docsDir, '**/*.{md,mdx}')];
    },
    async loadContent() {
      const registry = await loadRegistry(siteDir);
      const wanted = new Set(registry.map(({ feature }) => feature));
      const pagesByFeature = {};

      for (const filePath of walkDir(docsDir)) {
        const source = fs.readFileSync(filePath, 'utf8');
        // scanSource skips code fences, comments and inline code.
        const features = [
          ...new Set(scanSource(source).releaseNoteHeaders.map(({ featureName }) => featureName)),
        ].filter((name) => wanted.has(name));
        if (!features.length) continue;
        const { data: frontmatter } = matter(source);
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

      let addedAt = {};
      if (hasFullHistory(siteDir)) {
        const ignoreRevs = readIgnoreRevs(siteDir);
        const cache = new Map();
        addedAt = Object.fromEntries(
          registry.map(({ feature, stage }) => [feature, stageDate(siteDir, feature, stage, ignoreRevs, cache)])
        );
      } else {
        console.warn('[release-updates] Shallow git clone: listing features in registry order, without dates.');
      }
      return { updates: buildUpdates({ registry, pagesByFeature, addedAt, overrides, limit }) };
    },
    async contentLoaded({ content, actions }) {
      actions.setGlobalData(content);
    },
  };
};
