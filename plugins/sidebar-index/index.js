// Writes the docs sidebar to /sidebar-index.json at build time, with each page's title and
// description, so client code can answer "what else is in this section?" without shipping
// the whole sidebar in every page's bundle. Used by the WebMCP get_section_pages tool
// (src/client/webmcp). See readme/WEBMCP.md.
const fs = require('fs');
const path = require('path');

const OUTPUT_FILE = 'sidebar-index.json';

function normalizePath(href) {
  if (href === '/') return '/';
  return href.replace(/\/+$/, '');
}

// Converts Docusaurus sidebar props (the shape toSidebarsProp returns, the same data the
// rendered sidebar uses) into a compact tree. Pages carry the doc's title and description,
// not the sidebar label, because the label is often shortened for the narrow sidebar.
function buildSidebarIndex(sidebarsProp, docs) {
  const docsById = new Map(docs.map((doc) => [doc.id, doc]));
  const docsByPath = new Map(docs.map((doc) => [normalizePath(doc.permalink), doc]));

  function convert(item) {
    if (item.unlisted) return null;
    if (item.type === 'category') {
      const node = { type: 'section', title: item.label };
      if (item.href) node.path = normalizePath(item.href);
      const linkedDoc = node.path && docsByPath.get(node.path);
      const description = item.description || linkedDoc?.description;
      if (description) node.description = description;
      node.items = item.items.map(convert).filter(Boolean);
      return node;
    }
    if (item.type === 'link') {
      const doc = item.docId && docsById.get(item.docId);
      if (doc) {
        const node = { type: 'page', title: doc.title, path: normalizePath(doc.permalink) };
        if (doc.description) node.description = doc.description;
        return node;
      }
      if (item.href.startsWith('/')) return { type: 'page', title: item.label, path: normalizePath(item.href) };
      return { type: 'link', title: item.label, url: item.href };
    }
    return null; // html items carry no page
  }

  const sidebars = {};
  for (const [name, items] of Object.entries(sidebarsProp)) {
    sidebars[name] = items.map(convert).filter(Boolean);
  }
  return { sidebars };
}

function sidebarIndexPlugin() {
  let index = null;
  return {
    name: 'sidebar-index',
    async allContentLoaded({ allContent }) {
      // Required here, not at the top, so the unit tests for buildSidebarIndex don't load Docusaurus.
      const { toSidebarsProp } = require('@docusaurus/plugin-content-docs/lib/props.js');
      const version = allContent['docusaurus-plugin-content-docs']?.default?.loadedVersions?.[0];
      if (!version) throw new Error('sidebar-index: the default docs plugin has no loaded version.');
      index = buildSidebarIndex(toSidebarsProp(version), version.docs);
    },
    async postBuild({ outDir }) {
      if (!index) return;
      fs.writeFileSync(path.join(outDir, OUTPUT_FILE), JSON.stringify(index));
    },
  };
}

module.exports = sidebarIndexPlugin;
module.exports.buildSidebarIndex = buildSidebarIndex;
