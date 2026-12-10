// Parsing for /api/webmcp-log, with no I/O. See readme/WEBMCP.md#measuring-use.
// The leading underscore keeps Vercel from deploying this file as its own function.

// The tools the docs pages register. A call naming anything else isn't logged,
// so the endpoint can't be used to write arbitrary records.
const KNOWN_TOOLS = [
  'get_page_markdown',
  'get_section_pages',
  'report_docs_problem',
  'set_sdk_language',
  'search_temporal_knowledge_sources',
];

const MAX_BODY_BYTES = 1024;
const MAX_PATH = 300;
const MAX_TOOL_NAME = 64;

// The tool name a rejected beacon claimed, for the rejection log line, so a tool
// missing from KNOWN_TOOLS shows up. Anything but a short plain name becomes null.
function claimedTool(tool) {
  if (typeof tool !== 'string' || !/^[\w.:-]+$/.test(tool)) return null;
  return tool.slice(0, MAX_TOOL_NAME);
}

// Turns a beacon body into a log record's fields, or { error }. navigator.sendBeacon
// sends text/plain, so the body may arrive as a string, a Buffer, or (when the
// caller sent JSON) an already-parsed object.
function parseBeacon(body) {
  let input = body;
  if (Buffer.isBuffer(input)) input = input.toString('utf8');
  if (typeof input === 'string') {
    if (Buffer.byteLength(input) > MAX_BODY_BYTES) return { error: 'too_large' };
    try {
      input = JSON.parse(input);
    } catch {
      return { error: 'invalid_json' };
    }
  }
  if (!input || typeof input !== 'object') return { error: 'invalid_body' };

  const { tool, ok, path } = input;
  if (!KNOWN_TOOLS.includes(tool)) return { error: 'unknown_tool', tool: claimedTool(tool) };
  if (typeof ok !== 'boolean') return { error: 'invalid_ok' };

  // Keep only the path of the page the call ran on: no host, query, or fragment.
  let page = null;
  if (typeof path === 'string' && path.startsWith('/')) {
    page = path.split(/[?#]/)[0].slice(0, MAX_PATH);
  }
  return { fields: { tool, ok, page } };
}

module.exports = { KNOWN_TOOLS, MAX_BODY_BYTES, parseBeacon };
