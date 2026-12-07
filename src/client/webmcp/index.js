// Registers WebMCP tools that let an AI agent running in the reader's browser read the
// current page as Markdown, list the other pages in its section, report a docs problem,
// and switch the page's SDK tabs.
// The Kapa widget registers a fifth, search_temporal_knowledge_sources, on its own
// (data-webmcp-enabled in docusaurus.config.js). See readme/WEBMCP.md.
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import { SDKS } from '@site/src/constants/sdks';
import { getMarkdownPath } from '@site/src/components/LLMActions/markdownPath';
import {
  textResult,
  findSdk,
  resolvePagePath,
  buildFeedbackBody,
  selectSdkTabs,
  describeSdkSelection,
  findSectionPages,
  formatSectionPages,
  withUsageBeacon,
} from './lib';

const SDK_IDS = SDKS.map(({ id }) => id);

const getPageMarkdown = {
  name: 'get_page_markdown',
  description:
    'Returns a Temporal documentation page as Markdown. Without a path, returns the page open in the browser. ' +
    'The Markdown includes the content of every SDK tab, not only the selected one, and leaves out navigation ' +
    'and other page chrome.',
  inputSchema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'A docs path, such as /workflows, or a docs.temporal.io URL. Defaults to the page open in the browser.',
      },
    },
  },
  annotations: { readOnlyHint: true },
  async execute({ path } = {}) {
    const resolved = resolvePagePath(path, window.location.pathname);
    if (resolved.error) return textResult(resolved.error, true);
    const mdPath = getMarkdownPath(resolved.path);
    try {
      const response = await fetch(mdPath, { headers: { Accept: 'text/markdown' } });
      const text = await response.text();
      // A missing page returns 404 with suggested pages in the body, which is still useful.
      return textResult(text, !response.ok);
    } catch (error) {
      return textResult(`Couldn't fetch ${mdPath}: ${String(error)}`, true);
    }
  },
};

const reportDocsProblem = {
  name: 'report_docs_problem',
  description:
    'Sends a report of a problem with the Temporal docs or with Temporal itself, such as a wrong flag, ' +
    'a missing page, or an SDK that behaves differently from what a page says. Each call stores one report, ' +
    'which the Temporal docs team reads in full, and returns its ID.',
  inputSchema: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'One-line summary, up to 120 characters.' },
      message: { type: 'string', description: 'What happened, at least 20 characters and up to 2,000.' },
      expected: { type: 'string', description: 'What the docs said, or the expected behavior. Up to 1,000 characters.' },
      context: { type: 'string', description: 'The task in progress when the problem occurred. Up to 1,000 characters.' },
      category: { type: 'string', enum: ['documentation', 'docs_search', 'product', 'other'] },
      severity: {
        type: 'string',
        enum: ['high', 'medium', 'low'],
        description: 'high: blocked. medium: a workaround exists. low: an annoyance.',
      },
      page_url: { type: 'string', description: 'The page the report is about. Defaults to the page open in the browser.' },
      product_version: { type: 'string', description: 'SDK, CLI, or server version, if relevant.' },
      agent: { type: 'string', description: 'Name of the agent or product sending the report.' },
    },
    required: ['title', 'message'],
  },
  async execute(input) {
    const body = buildFeedbackBody(input, window.location.href);
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        return textResult(`The report wasn't stored (${response.status}): ${result.error || 'unknown error'}`, true);
      }
      return textResult(result.message || 'Report received.');
    } catch (error) {
      return textResult(`Couldn't send the report: ${String(error)}`, true);
    }
  },
};

function readTabGroups() {
  return [...document.querySelectorAll('[role="tablist"]')].map((list) =>
    [...list.querySelectorAll('[role="tab"]')].map((tab) => ({
      label: tab.textContent.trim(),
      selected: tab.getAttribute('aria-selected') === 'true',
      select: () => tab.click(),
    })),
  );
}

const setSdkLanguage = {
  name: 'set_sdk_language',
  description:
    'Switches the SDK language tabs on the page open in the browser, so the page shows code and instructions ' +
    'for that SDK. The selection persists on later pages. When the page has no tabs for that SDK, returns the ' +
    'SDKs it has tabs for.',
  inputSchema: {
    type: 'object',
    properties: {
      sdk: { type: 'string', enum: SDK_IDS, description: 'The SDK to show.' },
    },
    required: ['sdk'],
  },
  async execute({ sdk } = {}) {
    const match = findSdk(sdk, SDKS);
    if (!match) return textResult(`Unknown SDK "${sdk}". Known SDKs: ${SDK_IDS.join(', ')}.`, true);
    const result = selectSdkTabs(readTabGroups(), match, SDKS);
    return textResult(describeSdkSelection(result, match));
  },
};

// Written at build time by plugins/sidebar-index. Fetched once, on the first call.
let sidebarIndex = null;

async function loadSidebarIndex() {
  if (!sidebarIndex) {
    const response = await fetch('/sidebar-index.json');
    if (!response.ok) throw new Error(`/sidebar-index.json returned ${response.status}`);
    sidebarIndex = await response.json();
  }
  return sidebarIndex;
}

const getSectionPages = {
  name: 'get_section_pages',
  description:
    'Lists the pages in the same section of the Temporal docs sidebar as a page: the section title and its ' +
    'place in the sidebar, each page and subsection with its URL and description, and the previous and next ' +
    'pages in sidebar order. Without a path, uses the page open in the browser. When the page is a section ' +
    'overview, lists the pages in that section.',
  inputSchema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'A docs path, such as /workflows, or a docs.temporal.io URL. Defaults to the page open in the browser.',
      },
    },
  },
  annotations: { readOnlyHint: true },
  async execute({ path } = {}) {
    const resolved = resolvePagePath(path, window.location.pathname);
    if (resolved.error) return textResult(resolved.error, true);
    let index;
    try {
      index = await loadSidebarIndex();
    } catch (error) {
      return textResult(`Couldn't load the sidebar: ${String(error)}`, true);
    }
    const result = findSectionPages(index, resolved.path);
    if (!result) return textResult(`${resolved.path} isn't in the docs sidebar.`);
    return textResult(formatSectionPages(result, resolved.path, window.location.origin));
  },
};

// Counts the call at /api/webmcp-log: the tool name, whether it succeeded, and the
// page path. Nothing the agent sent or got back. See readme/WEBMCP.md#measuring-use.
function sendUsage(tool, ok) {
  const body = JSON.stringify({ tool, ok, path: window.location.pathname });
  try {
    if (navigator.sendBeacon?.('/api/webmcp-log', body)) return;
  } catch {
    // Fall through to fetch.
  }
  fetch('/api/webmcp-log', { method: 'POST', body, keepalive: true }).catch(() => {});
}

// Wraps registerTool so every tool registered on the page from here on, including the
// Kapa widget's search tool, sends a usage beacon when it runs. A tool registered
// before this module loads isn't counted.
function countToolCalls(modelContext) {
  const register = modelContext.registerTool;
  try {
    modelContext.registerTool = function registerCounted(tool, ...rest) {
      return register.call(this, withUsageBeacon(tool, sendUsage), ...rest);
    };
  } catch (error) {
    console.error('Failed to count WebMCP tool calls:', error);
  }
}

function registerTools() {
  // The Kapa widget looks for document.modelContext. Earlier drafts of the proposal used navigator.
  const modelContext = document.modelContext ?? navigator.modelContext;
  if (!modelContext?.registerTool) return;
  countToolCalls(modelContext);
  for (const tool of [getPageMarkdown, getSectionPages, reportDocsProblem, setSdkLanguage]) {
    try {
      Promise.resolve(modelContext.registerTool(tool)).catch((error) =>
        console.error(`Failed to register the WebMCP tool ${tool.name}:`, error),
      );
    } catch (error) {
      console.error(`Failed to register the WebMCP tool ${tool.name}:`, error);
    }
  }
}

if (ExecutionEnvironment.canUseDOM) {
  registerTools();
}
