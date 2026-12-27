const { CATALOG_TYPE, aiCatalog } = require('./_mcp-card-lib');
const { serveDocument } = require('./_mcp-card-serve');

// The AI Catalog for docs.temporal.io, served at /.well-known/ai-catalog.json
// through a rewrite in vercel.json. See readme/AGENT-RETRIEVE.md#discovery.
module.exports = (request, response) => serveDocument(request, response, { document: aiCatalog(), mediaType: CATALOG_TYPE });
