import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeEntities, decodeHit } from '../src/theme/SearchBar/decodeHit.ts';

test('decodes one level of HTML entities', () => {
  assert.equal(decodeEntities('Signals, Queries, &amp; Updates'), 'Signals, Queries, & Updates');
  assert.equal(decodeEntities('List&lt;String&gt; &quot;x&quot; it&#39;s'), 'List<String> "x" it\'s');
  // Algolia's highlight escapes the stored entity again; one level comes off
  // here and InstantSearch's Highlight removes the other.
  assert.equal(decodeEntities('&amp;amp;'), '&amp;');
});

test('strips the zero-width space Docusaurus adds before heading anchors', () => {
  assert.equal(decodeEntities('Sending Signals\u200B'), 'Sending Signals');
});

test('decodes hierarchy, content, and highlight and snippet values', () => {
  const hit = {
    objectID: '1',
    type: 'lvl1',
    hierarchy: { lvl0: 'Develop', lvl1: 'Signals &amp; Updates\u200B', lvl2: null },
    content: 'Use &lt;code&gt;',
    _highlightResult: {
      hierarchy: { lvl1: { value: 'Signals &amp;amp; __ais-highlight__Updates__/ais-highlight__', matchLevel: 'full' } },
      content: { value: 'Use &amp;lt;code&amp;gt;', matchLevel: 'none' },
    },
    _snippetResult: { content: { value: 'Use &amp;lt;code&amp;gt;', matchLevel: 'none' } },
  };
  const decoded = decodeHit(hit);
  assert.equal(decoded.hierarchy.lvl1, 'Signals & Updates');
  assert.equal(decoded.hierarchy.lvl2, null);
  assert.equal(decoded.content, 'Use <code>');
  assert.equal(decoded._highlightResult.hierarchy.lvl1.value, 'Signals &amp; __ais-highlight__Updates__/ais-highlight__');
  assert.equal(decoded._highlightResult.hierarchy.lvl1.matchLevel, 'full');
  assert.equal(decoded._snippetResult.content.value, 'Use &lt;code&gt;');
  assert.equal(decoded.objectID, '1');
  // The original hit is left alone.
  assert.equal(hit.hierarchy.lvl1, 'Signals &amp; Updates\u200B');
});
