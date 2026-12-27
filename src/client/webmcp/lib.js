// Pure helpers for the WebMCP tools in ./index.js. No DOM or Docusaurus imports, so
// `node --test` can run them. See readme/WEBMCP.md.

const DOCS_HOST = 'docs.temporal.io';

// The value every tool sends as `src`, so the feedback log can count WebMCP reports.
const WEBMCP_SRC = 'webmcp';

// Extra names an agent might use for an SDK, beyond its id, tab key, and label.
const SDK_ALIASES = {
  golang: 'go',
  csharp: 'dotnet',
  'c#': 'dotnet',
  net: 'dotnet',
};

function textResult(text, isError = false) {
  return { content: [{ type: 'text', text }], isError };
}

// Finds the SDK an agent asked for by id ("python"), tab key ("py"), label ("Python"),
// or alias ("golang"). Returns the entry from `sdks` or null.
function findSdk(input, sdks) {
  if (typeof input !== 'string') return null;
  const wanted = input.trim().toLowerCase().replace(/^\./, '');
  const id = SDK_ALIASES[wanted] || wanted;
  return (
    sdks.find(
      (sdk) =>
        sdk.id === id || sdk.tabKey === id || sdk.label.toLowerCase().replace(/^\./, '') === id,
    ) || null
  );
}

// Turns what an agent passed as a page into a site path: no host, query, fragment, `.md`,
// or trailing slash. Accepts nothing (the current page), a path, or a docs.temporal.io URL.
// Returns { path } or { error }.
function resolvePagePath(input, currentPath) {
  const raw = typeof input === 'string' ? input.trim() : '';
  let pathname;
  if (!raw) {
    pathname = currentPath;
  } else if (/^https?:\/\//i.test(raw)) {
    let url;
    try {
      url = new URL(raw);
    } catch {
      return { error: `"${raw}" isn't a valid URL.` };
    }
    if (url.hostname !== DOCS_HOST) {
      return { error: `Only ${DOCS_HOST} pages are available, by path (such as /workflows) or URL.` };
    }
    pathname = url.pathname;
  } else {
    pathname = raw.startsWith('/') ? raw : `/${raw}`;
    pathname = pathname.split(/[?#]/)[0];
  }
  pathname = pathname.replace(/\.md$/, '').replace(/\/index$/, '/').replace(/\/+$/, '');
  return { path: pathname || '/' };
}

// Builds the JSON body for POST /api/feedback from the tool's input. The endpoint validates
// and normalizes the fields itself (see readme/FEEDBACK.md); this only drops empty ones
// and fills in the page and surface.
function buildFeedbackBody(input, pageUrl) {
  const fields = ['title', 'message', 'expected', 'context', 'category', 'severity', 'product_version', 'agent'];
  const body = {};
  for (const field of fields) {
    const value = input?.[field];
    if (typeof value === 'string' && value.trim()) body[field] = value.trim();
  }
  const page = typeof input?.page_url === 'string' && input.page_url.trim() ? input.page_url.trim() : pageUrl;
  if (page) body.page_url = page;
  body.src = WEBMCP_SRC;
  return body;
}

// Selects `sdk` in every tab group on the page that has a tab for it. `tablists` is a list
// of tab groups, each a list of tabs shaped { label, selected, select() }, so this works on
// the DOM and on plain objects in tests. Returns counts plus the SDK labels the page offers.
function selectSdkTabs(tablists, sdk, sdks) {
  let switched = 0;
  let alreadySelected = 0;
  const available = new Set();
  for (const tabs of tablists) {
    let target = null;
    for (const tab of tabs) {
      const match = findSdk(tab.label, sdks);
      if (match) available.add(match.label);
      if (match === sdk && !target) target = tab;
    }
    if (!target) continue;
    if (target.selected) {
      alreadySelected += 1;
    } else {
      target.select();
      switched += 1;
    }
  }
  const order = sdks.map((s) => s.label);
  return {
    switched,
    alreadySelected,
    available: [...available].sort((a, b) => order.indexOf(a) - order.indexOf(b)),
  };
}

function describeSdkSelection(result, sdk) {
  const { switched, alreadySelected, available } = result;
  if (available.length === 0) return 'This page has no SDK language tabs.';
  if (switched + alreadySelected === 0) {
    return `This page has no ${sdk.label} tabs. It has tabs for ${available.join(', ')}.`;
  }
  const groups = (n) => `${n} tab group${n === 1 ? '' : 's'}`;
  const parts = [];
  if (switched) parts.push(`Switched ${groups(switched)} to ${sdk.label}.`);
  if (alreadySelected) parts.push(`${groups(alreadySelected)} already showed ${sdk.label}.`);
  return parts.join(' ');
}

// Finds a page in the sidebar index that plugins/sidebar-index writes to /sidebar-index.json.
// Returns null when the page isn't in any sidebar. Otherwise returns:
// - section: the category the page belongs to, or the category the page is the overview of.
//   null when the page sits at the top level of a sidebar.
// - items: the pages and subsections in that section (the sidebar's top level when section is null).
// - breadcrumb: the categories from the top of the sidebar down to the section.
// - isOverview: true when the page is the section's own overview page.
// - previous, next: the neighboring pages in sidebar order, or null.
function findSectionPages(index, pagePath) {
  for (const items of Object.values(index?.sidebars || {})) {
    const found = findNode(items, pagePath, []);
    if (!found) continue;
    const { node, ancestors } = found;
    const isOverview = node.type === 'section';
    const section = isOverview ? node : ancestors[ancestors.length - 1] || null;
    const breadcrumb = isOverview ? [...ancestors, node] : ancestors;
    const ordered = flattenPaths(items);
    const position = ordered.findIndex((entry) => entry.path === pagePath);
    return {
      section,
      items: section ? section.items : items,
      breadcrumb,
      isOverview,
      previous: position > 0 ? ordered[position - 1] : null,
      next: position >= 0 && position < ordered.length - 1 ? ordered[position + 1] : null,
    };
  }
  return null;
}

function findNode(items, pagePath, ancestors) {
  for (const node of items) {
    if (node.path === pagePath) return { node, ancestors };
    if (node.type === 'section') {
      const found = findNode(node.items, pagePath, [...ancestors, node]);
      if (found) return found;
    }
  }
  return null;
}

// Every page in sidebar order, including section overview pages, as { title, path }.
function flattenPaths(items, out = []) {
  for (const node of items) {
    if (node.path) out.push({ title: node.title, path: node.path });
    if (node.type === 'section') flattenPaths(node.items, out);
  }
  return out;
}

function countPages(items) {
  return items.reduce((n, node) => n + (node.type === 'section' ? (node.path ? 1 : 0) + countPages(node.items) : 1), 0);
}

// Renders findSectionPages' result as Markdown with absolute links on `origin`.
function formatSectionPages(result, pagePath, origin) {
  const link = (node) => `[${node.title}](${origin}${node.path})`;
  const describe = (node) => (node.description ? `: ${node.description}` : '');
  const lines = [];
  const title = result.section ? result.section.title : 'Top-level pages';
  lines.push(`# ${title}`, '');
  if (result.breadcrumb.length > 1) {
    lines.push(`Location: ${result.breadcrumb.map((node) => node.title).join(' > ')}`, '');
  }
  if (result.section?.description) lines.push(result.section.description, '');
  if (result.section?.path) {
    const marker = result.isOverview ? ' (this page)' : '';
    lines.push(`Section overview: ${link(result.section)}${marker}`, '');
  }
  lines.push('Pages in this section, in sidebar order:', '');
  for (const node of result.items) {
    if (node.type === 'link') {
      lines.push(`- [${node.title}](${node.url}) (external link)`);
    } else if (node.type === 'section') {
      const count = countPages(node.items) + (node.path ? 1 : 0);
      const name = node.path ? link(node) : node.title;
      lines.push(`- Subsection ${name}, ${count} page${count === 1 ? '' : 's'}${describe(node)}`);
    } else {
      const marker = node.path === pagePath ? ' (this page)' : '';
      lines.push(`- ${link(node)}${marker}${describe(node)}`);
    }
  }
  if (result.previous || result.next) lines.push('');
  if (result.previous) lines.push(`Previous page: ${link(result.previous)}`);
  if (result.next) lines.push(`Next page: ${link(result.next)}`);
  return lines.join('\n');
}

// Returns a copy of a WebMCP tool whose execute calls send(name, ok) after each call.
// ok is false when the call threw or returned isError. A failing send never affects the
// call's result. Objects without an execute function are returned unchanged.
function withUsageBeacon(tool, send) {
  if (!tool || typeof tool.execute !== 'function') return tool;
  const { execute } = tool;
  return {
    ...tool,
    async execute(...args) {
      let ok = false;
      try {
        const result = await execute.apply(tool, args);
        ok = !result?.isError;
        return result;
      } finally {
        try {
          send(tool.name, ok);
        } catch {
          // Counting is best effort.
        }
      }
    },
  };
}

module.exports = {
  withUsageBeacon,
  WEBMCP_SRC,
  textResult,
  findSdk,
  resolvePagePath,
  buildFeedbackBody,
  selectSdkTabs,
  describeSdkSelection,
  findSectionPages,
  formatSectionPages,
};
