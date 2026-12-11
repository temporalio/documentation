// JSON-RPC handling for the no-auth MCP endpoint in api/mcp.js. No I/O: the
// search is passed in, so this can be unit tested without Kapa or Vercel. The
// leading underscore keeps Vercel from deploying this file as its own function.

const { LIMITS } = require('./_retrieve-lib');
const { CATEGORIES, LIMITS: FEEDBACK_LIMITS, SEVERITIES } = require('./_feedback-lib');

const TOOL_NAME = 'search_temporal_knowledge_sources';
const FEEDBACK_TOOL_NAME = 'give_feedback';
const SERVER_INFO = { name: 'temporal-docs-open', title: 'Temporal Docs (no sign-in)', version: '1.0.0' };
// Newest first. A client that asks for a version we don't know gets the newest.
const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];

const INSTRUCTIONS =
  'Search the Temporal documentation, SDK references, code samples, community forum answers, and the blog. ' +
  `Call ${TOOL_NAME} with a specific question and cite the returned page URLs. ` +
  `Call ${FEEDBACK_TOOL_NAME} when the docs are wrong, missing, or unclear, or when the search tool misbehaves.`;

const TOOL = {
  name: TOOL_NAME,
  description:
    'Search the Temporal documentation, SDK references, code samples, community forum answers, and the blog. ' +
    'Returns the most relevant passages, each with the page URL to cite. Ask a specific question ' +
    'or describe the task, such as "how do I retry an Activity with exponential backoff in Go".',
  inputSchema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        maxLength: LIMITS.q,
        description: 'The question or task to search for.',
      },
      job_to_be_done: {
        type: 'string',
        maxLength: LIMITS.jtb,
        description: 'Optional. What the user is trying to accomplish. Used to improve the docs.',
      },
    },
    required: ['query'],
  },
  annotations: { readOnlyHint: true, openWorldHint: true },
};

const FEEDBACK_TOOL = {
  name: FEEDBACK_TOOL_NAME,
  description:
    'Report a problem you hit while working with Temporal so the Temporal docs team can fix it. Use this when the ' +
    'documentation is missing, unclear, outdated, wrong, or contradicts itself; when Temporal itself has a bug, a ' +
    'limitation, or a missing feature; or when the search tool on this server fails or misbehaves. Say what you were ' +
    'doing, what you expected, and what happened, and name the pages involved. Only call this for a concrete ' +
    'problem: not to test the tool and not to say there is nothing to report. Leave out credentials, personal data, ' +
    'and details of your own organization.',
  inputSchema: {
    type: 'object',
    properties: {
      title: { type: 'string', maxLength: FEEDBACK_LIMITS.title, description: "A one-line summary, such as 'Retry Policy page lists the wrong default'." },
      message: {
        type: 'string',
        maxLength: FEEDBACK_LIMITS.message,
        description: 'What happened: the wrong, missing, or contradictory information, or the error, with the pages involved.',
      },
      expected: { type: 'string', maxLength: FEEDBACK_LIMITS.expected, description: 'Optional. What you expected to happen or to find.' },
      context: { type: 'string', maxLength: FEEDBACK_LIMITS.context, description: 'Optional. What you were trying to accomplish.' },
      category: {
        type: 'string',
        enum: CATEGORIES,
        description:
          'Optional. Choose by what you saw. documentation: docs are missing, unclear, outdated, or wrong. ' +
          'docs_search: the search tool errored or returned irrelevant results. product: a bug or missing feature in ' +
          'Temporal itself. other: anything else. Defaults to other.',
      },
      severity: {
        type: 'string',
        enum: SEVERITIES,
        description: 'Optional. high if you are blocked, medium if you found a workaround, low for a minor annoyance. Defaults to medium.',
      },
      page_url: { type: 'string', maxLength: FEEDBACK_LIMITS.page_url, description: 'Optional. The docs page the report is about.' },
      product_version: { type: 'string', description: 'Optional. The SDK, CLI, or server version involved.' },
    },
    required: ['title', 'message'],
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
};

const ERRORS = {
  parse: -32700,
  invalidRequest: -32600,
  methodNotFound: -32601,
  invalidParams: -32602,
};

const reply = (id, result) => ({ jsonrpc: '2.0', id, result });
const failure = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

// Search results as Markdown for the model: one block per passage, with the
// page to cite and its raw Markdown. Custom Q&A answers have no URL.
function formatResults(results) {
  if (results.length === 0) return 'No results found. Try rephrasing the question.';
  return results
    .map((result) => {
      const lines = [];
      if (result.page_url) lines.push(`## ${result.page_url}`);
      if (result.source_url && result.source_url !== result.page_url) lines.push(`Markdown: ${result.source_url}`);
      lines.push('', result.content);
      return lines.join('\n');
    })
    .join('\n\n---\n\n');
}

const toolError = (text) => ({ content: [{ type: 'text', text }], isError: true });

// Runs the search tool. `search(q, jtb)` resolves to { status, body }.
async function callSearch(args, { search }) {
  const query = typeof args?.query === 'string' ? args.query.trim() : '';
  if (!query) return { error: [ERRORS.invalidParams, 'query is required and must be a non-empty string.'] };
  if (query.length > LIMITS.q) {
    return { result: toolError(`query is ${query.length} characters. Shorten it to ${LIMITS.q} or fewer.`) };
  }
  const jtb = typeof args.job_to_be_done === 'string' ? args.job_to_be_done.trim().slice(0, LIMITS.jtb) || null : null;

  const { status, body } = await search(query, jtb);
  if (status !== 200) return { result: toolError(body?.error || 'Search is unavailable. Try again later.') };
  return { result: { content: [{ type: 'text', text: formatResults(body) }] } };
}

// Runs the feedback tool. `feedback(input)` resolves to { status, body }. A
// rejected report is a tool error carrying the reason, so the agent can fix it.
async function callFeedback(args, { feedback }) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    return { error: [ERRORS.invalidParams, 'arguments must be an object with title and message.'] };
  }
  const { status, body } = await feedback(args);
  if (status !== 202) return { result: toolError(body?.error || "Feedback couldn't be saved. Try again later.") };
  return {
    result: { content: [{ type: 'text', text: `Thanks. Your report is recorded as ${body.id}. You don't need to send it again.` }] },
  };
}

async function callTool(params, handlers) {
  if (params?.name === TOOL_NAME) return callSearch(params.arguments, handlers);
  if (params?.name === FEEDBACK_TOOL_NAME) return callFeedback(params.arguments, handlers);
  return { error: [ERRORS.invalidParams, `Unknown tool: ${params?.name}`] };
}

// Handles one JSON-RPC message. Returns the response object, or null for a
// notification, which gets no body.
async function handleMessage(message, handlers) {
  if (!message || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0') {
    return failure(message?.id, ERRORS.invalidRequest, 'Not a JSON-RPC 2.0 message.');
  }
  const { id, method, params } = message;
  const isNotification = id === undefined || id === null;
  if (typeof method !== 'string') {
    // A response from the client to a server request. This server sends none.
    return null;
  }
  if (isNotification) return null;

  switch (method) {
    case 'initialize': {
      const requested = params?.protocolVersion;
      return reply(id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(requested) ? requested : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping':
      return reply(id, {});
    case 'tools/list':
      return reply(id, { tools: [TOOL, FEEDBACK_TOOL] });
    case 'tools/call': {
      const { result, error } = await callTool(params, handlers);
      return error ? failure(id, error[0], error[1]) : reply(id, result);
    }
    default:
      return failure(id, ERRORS.methodNotFound, `Method not found: ${method}`);
  }
}

// The agent name for the log and Kapa analytics. clientInfo is only sent on
// initialize and this server keeps no session, so the User-Agent's first
// product token ("claude-code/2.1.0 (cli)" gives "claude-code") stands in.
function agentFromUserAgent(userAgent) {
  const token = String(userAgent || '').trim().split(/[\s/]/)[0];
  return token ? token.slice(0, LIMITS.agent) : null;
}

module.exports = { ERRORS, FEEDBACK_TOOL, FEEDBACK_TOOL_NAME, TOOL, TOOL_NAME, agentFromUserAgent, formatResults, handleMessage };
