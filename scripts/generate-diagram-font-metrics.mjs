// Measures the advance width of each character in the site's diagram font
// (Aeonik, regular and bold) and writes plugins/pele/font-metrics.json.
// The Pele remark plugin sizes diagram boxes from this table at build time,
// where no browser is available to measure text.
//
// Run it after changing the font files in src/fonts/Aeonik:
//   node scripts/generate-diagram-font-metrics.mjs
//
// Needs Playwright's Chromium (`npx playwright install chromium`) or Google Chrome.

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = (file) => readFileSync(join(root, 'src/fonts/Aeonik', file)).toString('base64');

// Non-ASCII characters that appear in diagrams today get their own entries.
// Anything else falls back to an average width in the plugin.
function diagramCharacters() {
  const chars = new Set();
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.mdx?$/.test(name)) {
        for (const block of readFileSync(path, 'utf8').matchAll(/```mermaid\n([\s\S]*?)```/g)) {
          for (const ch of block[1]) if (ch.codePointAt(0) > 126) chars.add(ch);
        }
      }
    }
  };
  walk(join(root, 'docs'));
  // Common typographic characters, so a new diagram that uses them measures correctly.
  for (const ch of '–—‘’“”…•→←↑↓↔✓✗×÷≤≥≠±°') chars.add(ch);
  return [...chars].sort();
}

const extra = diagramCharacters();
const html = `<!DOCTYPE html><html><head><style>
@font-face{font-family:Aeonik;src:url(data:font/woff2;base64,${font('Aeonik-Regular.woff2')}) format('woff2');font-weight:400}
@font-face{font-family:Aeonik;src:url(data:font/woff2;base64,${font('Aeonik-Bold.woff2')}) format('woff2');font-weight:700}
</style></head><body></body></html>`;

// Prefer Playwright's own Chromium; fall back to an installed Google Chrome.
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage();
await page.setContent(html);
const metrics = await page.evaluate(async (extraChars) => {
  await Promise.all([document.fonts.load('400 100px Aeonik'), document.fonts.load('700 100px Aeonik')]);
  const ctx = document.createElement('canvas').getContext('2d');
  const out = { unitsPerEm: 1000 };
  for (const [name, weight] of [['regular', 400], ['bold', 700]]) {
    ctx.font = `${weight} 1000px Aeonik`;
    const ascii = [];
    for (let c = 32; c < 127; c++) ascii.push(Math.round(ctx.measureText(String.fromCharCode(c)).width));
    const other = {};
    for (const ch of extraChars) other[ch] = Math.round(ctx.measureText(ch).width);
    out[name] = { ascii, other };
  }
  return out;
}, extra);
await browser.close();

if (metrics.regular.ascii.every((w, i, a) => w === a[0])) {
  throw new Error('Every character measured the same width; the font did not load.');
}
const out = join(root, 'plugins/pele/font-metrics.json');
writeFileSync(out, JSON.stringify({ font: 'Aeonik', ...metrics }, null, 0) + '\n');
console.log(`Wrote ${out}: ${metrics.regular.ascii.length} ASCII and ${extra.length} other characters.`);
