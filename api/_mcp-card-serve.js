const { etag } = require('./_mcp-card-lib');

// Serves a JSON discovery document with the headers the MCP server card
// discovery doc requires of a hosted card: CORS for browser-based clients, a
// media type, and an ETag with 304 on a match. Shared by the card and the AI
// Catalog functions. The leading underscore keeps Vercel from deploying this
// file as its own function.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, If-None-Match',
  'Access-Control-Expose-Headers': 'ETag',
};

function serveDocument(request, response, { document, mediaType }) {
  for (const [key, value] of Object.entries(CORS)) response.setHeader(key, value);

  if (request.method === 'OPTIONS') {
    response.status(204).send();
    return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD, OPTIONS');
    response.status(405).send();
    return;
  }

  const body = JSON.stringify(document);
  const tag = etag(body);
  response.setHeader('Content-Type', `${mediaType}; charset=utf-8`);
  response.setHeader('Cache-Control', 'public, max-age=3600');
  response.setHeader('ETag', tag);

  const match = request.headers['if-none-match'];
  if (match && match.split(',').some((value) => value.trim() === tag)) {
    response.status(304).send();
    return;
  }
  response.status(200).send(request.method === 'HEAD' ? undefined : body);
}

module.exports = { CORS, serveDocument };
