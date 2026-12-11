#!/usr/bin/env node
/**
 * Renders every diagram in bin/diagrams/definitions/ to static/diagrams/, in a
 * light and a dark variant. See readme/UTILITIES.md#generate-diagrams.
 *
 *   yarn generate:diagrams                    # all diagrams
 *   yarn generate:diagrams temporal-cluster   # one diagram, by file name
 *   yarn generate:diagrams --check            # fail if any SVG is out of date
 */
const fs = require('fs');
const path = require('path');
const { render } = require('./diagrams/lib');

const ROOT = path.resolve(__dirname, '..');
const DEFINITIONS_DIR = path.join(__dirname, 'diagrams/definitions');
const OUT_DIR = path.join(ROOT, 'static/diagrams');

function outputPath(name, theme) {
  return path.join(OUT_DIR, theme === 'light' ? `${name}.svg` : `${name}-dark.svg`);
}

async function main() {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const requested = args.filter((a) => !a.startsWith('--'));

  const available = fs
    .readdirSync(DEFINITIONS_DIR)
    .filter((f) => f.endsWith('.js'))
    .map((f) => path.basename(f, '.js'))
    .sort();
  const unknown = requested.filter((n) => !available.includes(n));
  if (unknown.length) {
    console.error(`Unknown diagram: ${unknown.join(', ')}. Known: ${available.join(', ')}`);
    process.exit(1);
  }

  const stale = [];
  for (const name of requested.length ? requested : available) {
    const file = path.join(DEFINITIONS_DIR, `${name}.js`);
    const definition = require(file);
    const source = path.relative(ROOT, file);
    for (const theme of ['light', 'dark']) {
      const out = outputPath(name, theme);
      const svg = await render(definition, theme, source);
      if (check) {
        if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== svg) stale.push(path.relative(ROOT, out));
      } else {
        fs.writeFileSync(out, svg);
        console.log(`wrote ${path.relative(ROOT, out)}`);
      }
    }
  }

  if (check) {
    if (stale.length) {
      console.error(`Out of date with their definitions; run yarn generate:diagrams:\n  ${stale.join('\n  ')}`);
      process.exit(1);
    }
    console.log('All generated diagrams match their definitions.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
