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
      return { error: `Only ${DOCS_HOST} pages are available. Pass a path such as /workflows.` };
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

module.exports = {
  WEBMCP_SRC,
  textResult,
  findSdk,
  resolvePagePath,
  buildFeedbackBody,
  selectSdkTabs,
  describeSdkSelection,
};
