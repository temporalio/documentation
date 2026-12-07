const yaml = require('js-yaml');

/**
 * The HTML page a generated .md file was made from: `<siteUrl>/<urlPath>`,
 * with the homepage (`index`) at `<siteUrl>/`. Matches the canonical URL
 * Docusaurus puts in the page's <head>.
 */
function canonicalUrl(siteUrl, urlPath) {
  const base = siteUrl.replace(/\/+$/, '');
  return urlPath === 'index' ? `${base}/` : `${base}/${urlPath}`;
}

/**
 * The YAML frontmatter block that opens each generated .md file, so an agent
 * can read the page's metadata without parsing the body. Fields come out in a
 * fixed order and empty ones are left out. `last-updated` is hyphenated
 * because that's the key agent-readiness checks look for. See
 * readme/MARKDOWN_PIPELINE.md.
 *
 * js-yaml quotes values that need it (a `: ` or `#` in a title, a date-like
 * string) and `lineWidth: -1` keeps long descriptions on one line.
 */
function buildFrontmatter({ title, description, canonical, lastUpdated }) {
  const fields = [
    ['title', title],
    ['description', description],
    ['canonical', canonical],
    ['last-updated', lastUpdated],
  ];
  const data = {};
  for (const [key, value] of fields) {
    if (typeof value === 'string' && value.trim()) data[key] = value.trim();
  }
  if (Object.keys(data).length === 0) return '';
  return `---\n${yaml.dump(data, { lineWidth: -1 })}---\n`;
}

module.exports = { canonicalUrl, buildFrontmatter };
