// Registers WebMCP tools that let an AI agent running in the reader's browser read the
// current page as Markdown, report a docs problem, and switch the page's SDK tabs.
// The Kapa widget registers a fourth, search_temporal_knowledge_sources, on its own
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
} from './lib';

const SDK_IDS = SDKS.map(({ id }) => id);

const getPageMarkdown = {
  name: 'get_page_markdown',
  description:
    'Return a Temporal documentation page as clean Markdown. With no path, returns the page the user is on. ' +
    'The Markdown includes the content of every SDK tab, not only the one shown, and leaves out navigation ' +
    'and page chrome. Prefer it to reading the page text when you need the full page.',
  inputSchema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'A docs path such as /workflows, or a docs.temporal.io URL. Omit for the current page.',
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
    'Report a specific problem you hit with the Temporal docs or with Temporal itself, such as a wrong flag, ' +
    'a missing page, or an SDK that behaves differently from what a page says. The docs team reads every ' +
    'report. Send each problem once, only when something went wrong, and leave out personal data and credentials.',
  inputSchema: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'One-line summary, up to 120 characters.' },
      message: { type: 'string', description: 'What happened, at least 20 characters and up to 2,000.' },
      expected: { type: 'string', description: 'What the docs said, or what you expected. Up to 1,000 characters.' },
      context: { type: 'string', description: 'What you were trying to do. Up to 1,000 characters.' },
      category: { type: 'string', enum: ['documentation', 'docs_search', 'product', 'other'] },
      severity: {
        type: 'string',
        enum: ['high', 'medium', 'low'],
        description: 'high: blocked. medium: found a workaround. low: an annoyance.',
      },
      page_url: { type: 'string', description: 'The page the report is about. Defaults to the current page.' },
      product_version: { type: 'string', description: 'SDK, CLI, or server version, if relevant.' },
      agent: { type: 'string', description: 'Your name, such as the product you run in.' },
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
    'Switch the SDK language tabs on the current page, so the user sees code and instructions for that SDK. ' +
    "The choice is remembered on later pages. Returns which SDKs the page has tabs for if it doesn't have the one asked for.",
  inputSchema: {
    type: 'object',
    properties: {
      sdk: { type: 'string', enum: SDK_IDS, description: 'The SDK to show.' },
    },
    required: ['sdk'],
  },
  async execute({ sdk } = {}) {
    const match = findSdk(sdk, SDKS);
    if (!match) return textResult(`Unknown SDK "${sdk}". Use one of: ${SDK_IDS.join(', ')}.`, true);
    const result = selectSdkTabs(readTabGroups(), match, SDKS);
    return textResult(describeSdkSelection(result, match));
  },
};

function registerTools() {
  // The Kapa widget looks for document.modelContext. Earlier drafts of the proposal used navigator.
  const modelContext = document.modelContext ?? navigator.modelContext;
  if (!modelContext?.registerTool) return;
  for (const tool of [getPageMarkdown, reportDocsProblem, setSdkLanguage]) {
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
