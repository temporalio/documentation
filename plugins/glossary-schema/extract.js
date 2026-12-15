// Pulls glossary entries out of a page's mdast tree so StructuredData can
// describe them as a schema.org DefinedTermSet. Each `####` heading is a term;
// the paragraphs under it, as plain text, are its description. Kept free of
// Docusaurus and ESM-only unified utilities so node --test can exercise it
// with hand-built trees.

function plainText(node) {
  if (!node) return '';
  if (node.type === 'text' || node.type === 'inlineCode') return node.value;
  if (node.type === 'break') return ' ';
  // MDX expressions such as the {/* #cli */} heading-id comment carry no text.
  if (Array.isArray(node.children)) return node.children.map(plainText).join('');
  return '';
}

function collapse(text) {
  return text.replace(/\s+/g, ' ').trim();
}

// Fallback for trees that haven't been through Docusaurus's heading-id plugin
// (unit tests). In a real build, Docusaurus has already set data.id, which is
// the anchor the rendered page uses.
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function headingLink(heading) {
  const link = heading.children.find((child) => child.type === 'link');
  if (!link || !link.url || link.url.startsWith('#')) return undefined;
  return link.url;
}

/**
 * @param {object} tree mdast root
 * @param {{ depth?: number, stopAt?: RegExp }} [options]
 *   depth: heading depth of a term. stopAt: a shallower heading whose text
 *   matches ends the term list (the glossary's "Deprecated terms" section).
 * @returns {{ id: string, name: string, description: string, link?: string }[]}
 */
function extractTerms(tree, { depth = 4, stopAt = /deprecated/i } = {}) {
  const terms = [];
  let current = null;

  for (const node of tree.children || []) {
    if (node.type === 'heading') {
      if (node.depth < depth) {
        current = null;
        if (stopAt && stopAt.test(plainText(node))) break;
        continue;
      }
      if (node.depth === depth) {
        const name = collapse(plainText(node));
        const id = (node.data && (node.data.id || (node.data.hProperties && node.data.hProperties.id))) || slugify(name);
        current = { id, name, description: '' };
        const link = headingLink(node);
        if (link) current.link = link;
        terms.push(current);
        continue;
      }
    }
    if (current && node.type === 'paragraph') {
      current.description = collapse(`${current.description} ${plainText(node)}`);
    }
  }

  return terms.filter((term) => term.name && term.description);
}

module.exports = { extractTerms, plainText };
