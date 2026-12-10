// The MCP Server Card and AI Catalog that describe the no-auth MCP endpoint
// (api/mcp.js), so MCP clients and agents can discover it without being told the
// URL. No I/O, so the documents can be unit tested. The leading underscore keeps
// Vercel from deploying this file as its own function. See
// readme/AGENT-RETRIEVE.md#discovery.

const crypto = require('crypto');

const ORIGIN = 'https://docs.temporal.io';
const MCP_URL = `${ORIGIN}/api/mcp`;
// The card lives next to the endpoint it describes, the convention in the MCP
// server card discovery doc (<streamable-http-url>/server-card).
const CARD_URL = `${MCP_URL}/server-card`;
const CATALOG_URL = `${ORIGIN}/.well-known/ai-catalog.json`;

const CARD_TYPE = 'application/mcp-server-card+json';
const CATALOG_TYPE = 'application/ai-catalog+json';

// The fields match the card temporal.io publishes for the Kapa-hosted server in
// https://temporal.io/.well-known/ard.json. A card doesn't list tools and holds
// no credentials. The no-auth remote has no auth fields.
function serverCard() {
  return {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name: 'io.temporal/docs-open',
    version: '1.0.0',
    title: 'Temporal Docs MCP Server (no sign-in)',
    description:
      'Search the Temporal documentation, SDK references, code samples, community forum answers, and the blog, and ' +
      'report docs problems. Needs no sign-in.',
    websiteUrl: ORIGIN,
    icons: [{ src: 'https://temporal.io/android-chrome-512x512.png', mimeType: 'image/png', sizes: ['512x512'] }],
    remotes: [{ type: 'streamable-http', url: MCP_URL }],
  };
}

// specVersion is "0.9", the release candidate of the AI Catalog spec at the time
// of writing. The final spec uses "1.0".
function aiCatalog() {
  return {
    specVersion: '0.9',
    host: { displayName: 'Temporal Documentation' },
    entries: [
      {
        identifier: 'urn:air:docs.temporal.io:temporal-docs-open:mcp-server',
        displayName: 'Temporal Docs MCP Server (no sign-in)',
        type: CARD_TYPE,
        url: CARD_URL,
        description:
          'Search the Temporal documentation, SDK references, code samples, community forum answers, and the blog, and ' +
          'report docs problems over MCP, with no sign-in. The Kapa-hosted server at temporal.mcp.kapa.ai also searches ' +
          'community Slack answers but needs a Google or GitHub sign-in.',
      },
    ],
  };
}

// The entry to add to the `entries` array of https://temporal.io/.well-known/ard.json,
// which this repo doesn't publish. It carries the card inline, like the entry for
// the Kapa-hosted server, and adds the ARD field `representativeQueries`.
function ardEntry() {
  return {
    identifier: 'urn:air:temporal.io:server:temporal-docs-open-mcp-server',
    displayName: 'Temporal Docs MCP Server (no sign-in)',
    type: CARD_TYPE,
    data: serverCard(),
    description:
      'Search the Temporal documentation, SDK references, code samples, community forum answers, and the blog, and ' +
      'report docs problems, with no sign-in. The Kapa-hosted server above also searches community Slack answers but ' +
      'needs a Google or GitHub sign-in.',
    representativeQueries: [
      'How do I retry an Activity with exponential backoff in Go?',
      'What does a non-determinism error mean and how do I fix it?',
      'How do Temporal Cloud free credits work?',
    ],
  };
}

// A hash of the body, for the ETag and a 304 on If-None-Match.
function etag(body) {
  return `"${crypto.createHash('sha256').update(body).digest('hex').slice(0, 32)}"`;
}

module.exports = { CARD_TYPE, CARD_URL, CATALOG_TYPE, CATALOG_URL, MCP_URL, aiCatalog, ardEntry, etag, serverCard };
