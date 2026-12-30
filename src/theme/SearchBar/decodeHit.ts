// The DocSearch crawler stores heading and content text HTML-escaped, so a
// heading like "Signals, Queries, & Updates" is indexed as "&amp; Updates".
// Rendered as text, that shows a literal "&amp;". Algolia escapes highlight
// and snippet values again on top of that, and InstantSearch's Highlight and
// Snippet unescape only once, so they show "&amp;" too. Decode one level here,
// before anything renders.

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
};

// Docusaurus ends each heading with a zero-width space before its anchor
// link, and the crawler keeps it.
const ZERO_WIDTH_SPACE = /\u200B/g;

export function decodeEntities(value: string): string {
  return value.replace(/&(?:amp|lt|gt|quot|#39|#x27);/g, (entity) => ENTITIES[entity]).replace(ZERO_WIDTH_SPACE, '');
}

function decodeValues<T>(record: T): T {
  if (!record || typeof record !== 'object') {
    return record;
  }
  const decoded: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record as Record<string, unknown>)) {
    decoded[key] = typeof value === 'string' ? decodeEntities(value) : value;
  }
  return decoded as T;
}

// A highlight or snippet result: { value, matchLevel, ... } per attribute,
// with hierarchy results nested one level deeper.
function decodeHighlightResults<T>(results: T): T {
  if (!results || typeof results !== 'object') {
    return results;
  }
  const decoded: Record<string, unknown> = {};
  for (const [key, result] of Object.entries(results as Record<string, any>)) {
    if (result && typeof result.value === 'string') {
      decoded[key] = { ...result, value: decodeEntities(result.value) };
    } else if (result && typeof result === 'object' && !Array.isArray(result)) {
      decoded[key] = decodeHighlightResults(result);
    } else {
      decoded[key] = result;
    }
  }
  return decoded as T;
}

type DocSearchHit = {
  hierarchy?: Record<string, string | null>;
  content?: string | null;
  _highlightResult?: unknown;
  _snippetResult?: unknown;
};

export function decodeHit<T extends DocSearchHit>(hit: T): T {
  return {
    ...hit,
    hierarchy: decodeValues(hit.hierarchy),
    content: typeof hit.content === 'string' ? decodeEntities(hit.content) : hit.content,
    _highlightResult: decodeHighlightResults(hit._highlightResult),
    _snippetResult: decodeHighlightResults(hit._snippetResult),
  };
}

// Module-level so the hits hooks get the same function on every render.
// An inline function would make InstantSearch treat the widget as changed.
export function decodeHits<T extends DocSearchHit>(items: T[]): T[] {
  return items.map(decodeHit);
}
