const path = require('path');
const { extractTerms } = require('./extract');

// Adds the glossary's terms to the page's front matter as `definedTerms`, which
// src/theme/DocItem/StructuredData renders as DefinedTermSet JSON-LD. Same
// mechanism as plugins/og-image/remarkPlugin.js: mutating
// file.data.frontMatter in place during MDX compilation puts the field in the
// compiled module's `export const frontMatter`, so it reaches the page through
// useDoc() in both SSR and hydration, and ships only in that page's chunk.
//
// This runs from the docs preset's `remarkPlugins`, after Docusaurus's own
// plugins, so headings already carry the ids the rendered anchors use.
//
// options.files: site-relative paths of the pages to process.
function glossarySchemaRemarkPlugin(options = {}) {
  const files = (options.files || []).map((file) => path.normalize(file));

  return (tree, file) => {
    if (!file.path || !files.some((suffix) => path.normalize(file.path).endsWith(path.sep + suffix))) return;

    const frontMatter = file.data && file.data.frontMatter;
    if (!frontMatter || typeof frontMatter !== 'object') return;

    const terms = extractTerms(tree);
    if (terms.length > 0) frontMatter.definedTerms = terms;
  };
}

module.exports = glossarySchemaRemarkPlugin;
