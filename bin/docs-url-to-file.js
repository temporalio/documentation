#!/usr/bin/env node
// Prints the source file for each docs.temporal.io URL given on the command line.
//
//   node bin/docs-url-to-file.js https://docs.temporal.io/handling-messages#finishing-message-handlers /list-filter
//
// Uses the same routing helpers as bin/write-content-manifest.js, so a URL maps to the file
// Docusaurus builds it from (frontmatter slug, then id, then path). A URL with no page prints
// "not found"; check vercel.json for a redirect. The docs-slack-triage skill uses this to turn
// a link in a Slack thread into a file to read and edit.

const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { walkDir, resolveUrlPath } = require('../plugins/shared/docsRouting');
const { applyDefaults } = require('../plugins/shared/frontmatterDefaults');

const SITE_DIR = path.resolve(__dirname, '..');

// Mirrors the targets in bin/write-content-manifest.js.
const TARGETS = [
  { docsDir: 'docs', routeBasePath: '/' },
  { docsDir: 'ai-cookbook', routeBasePath: 'ai/cookbook' },
];

// Reduces a URL or path to the key buildUrlIndex uses: no host, query, hash, `.md`
// suffix, or leading and trailing slashes. The site root is "index".
function normalizeUrl(input) {
  let p = String(input).trim();
  p = p.replace(/^https?:\/\/[^/]+/i, '');
  p = p.replace(/[?#].*$/, '');
  p = p.replace(/\.md$/i, '');
  p = p.replace(/^\/+/, '').replace(/\/+$/, '');
  return p === '' ? 'index' : decodeURIComponent(p);
}

function buildUrlIndex({ siteDir = SITE_DIR, targets = TARGETS } = {}) {
  const index = new Map();
  for (const { docsDir, routeBasePath } of targets) {
    const dir = path.resolve(siteDir, docsDir);
    if (!fs.existsSync(dir)) continue;
    for (const filePath of walkDir(dir)) {
      const { data } = matter(fs.readFileSync(filePath, 'utf8'));
      const frontmatter = applyDefaults(filePath, data, { rootDir: siteDir });
      const urlPath = resolveUrlPath(dir, filePath, frontmatter, routeBasePath);
      index.set(urlPath, path.relative(siteDir, filePath));
    }
  }
  return index;
}

function lookup(index, url) {
  return index.get(normalizeUrl(url)) || null;
}

if (require.main === module) {
  const urls = process.argv.slice(2);
  if (urls.length === 0) {
    console.error('Usage: node bin/docs-url-to-file.js <url> [<url> ...]');
    process.exit(2);
  }
  const index = buildUrlIndex();
  let missing = 0;
  for (const url of urls) {
    const file = lookup(index, url);
    if (!file) missing++;
    console.log(`${url}\t${file || 'not found'}`);
  }
  process.exit(missing ? 1 : 0);
}

module.exports = { normalizeUrl, buildUrlIndex, lookup };
