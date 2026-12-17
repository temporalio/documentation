const { CARD_TYPE, serverCard } = require('../_mcp-card-lib');
const { serveDocument } = require('../_mcp-card-serve');

// The MCP Server Card for the no-auth MCP endpoint, at /api/mcp/server-card.
// See readme/AGENT-RETRIEVE.md#discovery.
module.exports = (request, response) => serveDocument(request, response, { document: serverCard(), mediaType: CARD_TYPE });
