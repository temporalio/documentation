#!/usr/bin/env node
/**
 * Generates the Temporal Service architecture diagrams used in
 * docs/encyclopedia/temporal-service/, in a light and a dark variant.
 *
 *   yarn generate:temporal-service-diagrams
 *
 * Each diagram is laid out here as a satori element tree, so it can be edited
 * as text and regenerated. Satori renders labels as glyph outlines: an SVG
 * loaded through <img> can't use the site's web fonts, so outlined text is the
 * only way the labels render in Aeonik and Inter for every reader. The page
 * supplies the text for screen readers through the image's alt text.
 *
 * Output goes to static/diagrams/<name>.svg (light) and <name>-dark.svg (dark).
 * Pages pair them with <CaptionedImage src=... srcDark=...>.
 */
const fs = require('fs');
const path = require('path');
const satori = require('satori').default;

const ROOT = path.resolve(__dirname, '..');
const FONTS_DIR = path.join(ROOT, 'src/fonts');
const OUT_DIR = path.join(ROOT, 'static/diagrams');

const FONTS = [
  {
    name: 'Aeonik',
    data: fs.readFileSync(path.join(FONTS_DIR, 'Aeonik/Aeonik-Light.woff')),
    weight: 300,
    style: 'normal',
  },
  {
    name: 'Inter',
    data: fs.readFileSync(path.join(FONTS_DIR, 'Inter/Inter-Regular.ttf')),
    weight: 400,
    style: 'normal',
  },
  {
    name: 'Noto Sans Mono',
    data: fs.readFileSync(path.join(FONTS_DIR, 'Noto Sans Mono/NotoSansMono-Regular.ttf')),
    weight: 400,
    style: 'normal',
  },
];

// Colors come from the reference image in temporalio/documentation#5926. The
// light theme keeps the same hues with a pale canvas and dark text. Text and
// accent colors meet WCAG AA (4.5:1) against the surface they sit on.
const THEMES = {
  light: {
    canvas: '#f6f6fc',
    canvasStroke: '#e1e2f3',
    panel: '#e5e6fa',
    panelStroke: '#a7aae0',
    panelBack: '#d8daf5',
    box: '#d9dbfb',
    boxStroke: '#5e63d3',
    text: '#141533',
    muted: '#3d4070',
    accent: '#08693b',
    focus: '#454ce7',
    focusStroke: '#2a30b8',
    focusText: '#ffffff',
  },
  dark: {
    canvas: '#141826',
    canvasStroke: '#252b45',
    panel: '#222c54',
    panelStroke: '#4a5290',
    panelBack: '#1a2246',
    box: '#383b63',
    boxStroke: '#8b8fe0',
    text: '#ffffff',
    muted: '#c9cbf2',
    accent: '#5afda0',
    focus: '#454ce7',
    focusStroke: '#a5a9ff',
    focusText: '#ffffff',
  },
};

// Stacked copies sit up and to the left of the front card, as in the reference.
const STACK_OFFSET = 4;
const PANEL_STACK_OFFSET = 14;

// ---------------------------------------------------------------------------
// Element helpers. Every element is absolutely positioned on the canvas.
// ---------------------------------------------------------------------------

function el(type, style, children) {
  return { type, props: { style, children } };
}

function abs(x, y, w, h, style = {}, children) {
  return el('div', { position: 'absolute', left: x, top: y, width: w, height: h, display: 'flex', ...style }, children);
}

function label(lines, { font = 'Inter', size = 18, weight = 400, color, mono = false }) {
  const family = mono ? 'Noto Sans Mono' : font;
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      fontFamily: family,
      fontSize: size,
      fontWeight: mono ? 400 : weight,
      color,
      lineHeight: 1.2,
      letterSpacing: mono ? 1.5 : 0,
    },
    lines.map((line) => el('div', { display: 'flex' }, line)),
  );
}

function centered(x, y, w, h, content, style = {}) {
  return abs(x, y, w, h, { alignItems: 'center', justifyContent: 'center', ...style }, content);
}

/** A service box. `stack` draws copies behind it to show it scales horizontally. */
function box(t, { x, y, w, h, lines, stack = false, focus = false }) {
  const fill = focus ? t.focus : t.box;
  const stroke = focus ? t.focusStroke : t.boxStroke;
  const text = focus ? t.focusText : t.text;
  const parts = [];
  if (stack) {
    for (const n of [2, 1]) {
      const o = n * STACK_OFFSET;
      parts.push(abs(x - o, y - o, w, h, { backgroundColor: fill, border: `1.5px solid ${stroke}` }));
    }
  }
  parts.push(
    centered(x, y, w, h, label(lines, { color: text }), {
      backgroundColor: fill,
      border: `1.5px solid ${stroke}`,
    }),
  );
  return parts;
}

/** A database cylinder with a label in its body. */
function cylinder(t, { x, y, w, h, lines }) {
  const ry = 14;
  const sw = 1.5;
  const l = sw / 2;
  const r = w - sw / 2;
  const top = ry + sw / 2;
  const bottom = h - ry - sw / 2;
  const body = `M ${l} ${top} L ${l} ${bottom} A ${w / 2 - l} ${ry} 0 0 0 ${r} ${bottom} L ${r} ${top}`;
  const svg = {
    type: 'svg',
    props: {
      width: w,
      height: h,
      viewBox: `0 0 ${w} ${h}`,
      children: [
        { type: 'path', props: { d: body, fill: t.box, stroke: t.boxStroke, strokeWidth: sw } },
        {
          type: 'ellipse',
          props: { cx: w / 2, cy: top, rx: w / 2 - l, ry, fill: t.box, stroke: t.boxStroke, strokeWidth: sw },
        },
      ],
    },
  };
  return [abs(x, y, w, h, {}, svg), centered(x, y + ry * 2, w, h - ry * 2, label(lines, { color: t.text }))];
}

/** The navy Temporal Service panel. `stack` shows replicated copies behind it. */
function servicePanel(t, { x, y, w, h, title, stack = false }) {
  const parts = [];
  if (stack) {
    for (const n of [2, 1]) {
      const o = n * PANEL_STACK_OFFSET;
      parts.push(abs(x - o, y - o, w, h, { backgroundColor: t.panelBack, border: `1.5px solid ${t.panelStroke}` }));
    }
  }
  parts.push(abs(x, y, w, h, { backgroundColor: t.panel, border: `1.5px solid ${t.panelStroke}` }));
  parts.push(centered(x, y + 24, w, 44, label([title], { font: 'Aeonik', size: 30, weight: 300, color: t.text })));
  return parts;
}

/** A dashed region with an uppercase monospace label, like "YOUR APPLICATION" in the reference. */
function region(t, { x, y, w, h, title }) {
  return [
    abs(x, y, w, h, { border: `1.5px dashed ${t.accent}` }),
    centered(x, y + 12, w, 24, label([title.toUpperCase()], { mono: true, size: 15, color: t.accent })),
  ];
}

/** A legend entry: a small icon followed by a description. */
function legendItem(t, { x, y, kind, text }) {
  const parts = [];
  const iw = 30;
  const ih = 20;
  const fill = kind === 'panel' ? t.panelBack : t.box;
  const stroke = kind === 'panel' ? t.panelStroke : t.boxStroke;
  for (const n of [2, 1, 0]) {
    const o = n * 4;
    parts.push(abs(x + 8 - o, y + 8 - o, iw, ih, { backgroundColor: n === 0 && kind === 'panel' ? t.panel : fill, border: `1.5px solid ${stroke}` }));
  }
  parts.push(abs(x + iw + 22, y, 260, 28, { alignItems: 'center' }, label([text], { size: 16, color: t.muted })));
  return parts;
}

// ---------------------------------------------------------------------------
// Diagrams
// ---------------------------------------------------------------------------

const DIAGRAMS = {
  // docs/encyclopedia/temporal-service/temporal-service.mdx
  'temporal-cluster': {
    title: 'A Temporal Service: the Temporal Server and its database',
    width: 840,
    height: 730,
    build(t) {
      const panel = { x: 114, y: 68, w: 640, h: 560 };
      const reg = { x: panel.x + 30, y: panel.y + 88, w: 580, h: 296 };
      const inner = { x: reg.x + 38, w: reg.w - 38 - 30 };
      const fe = { x: inner.x, y: reg.y + 64, w: inner.w, h: 64 };
      const rowY = fe.y + fe.h + 40;
      const cw = 152;
      const gap = (inner.w - 3 * cw) / 2;
      const db = { w: 200, h: 112 };

      return [
        ...servicePanel(t, { ...panel, title: 'Temporal Service', stack: true }),
        ...region(t, { ...reg, title: 'Temporal Server' }),
        ...box(t, { ...fe, lines: ['Frontend Service'], stack: true }),
        ...box(t, { x: inner.x, y: rowY, w: cw, h: 96, lines: ['History', 'Service'], stack: true }),
        ...box(t, { x: inner.x + cw + gap, y: rowY, w: cw, h: 96, lines: ['Matching', 'Service'], stack: true }),
        ...box(t, { x: inner.x + 2 * (cw + gap), y: rowY, w: cw, h: 96, lines: ['Worker', 'Service'], stack: true }),
        ...cylinder(t, {
          x: panel.x + (panel.w - db.w) / 2,
          y: reg.y + reg.h + 32,
          w: db.w,
          h: db.h,
          lines: ['Database'],
        }),
        ...legendItem(t, { x: 140, y: 664, kind: 'box', text: 'Horizontally scalable' }),
        ...legendItem(t, { x: 460, y: 664, kind: 'panel', text: 'Multi-Cluster Replication' }),
      ];
    },
  },
};

// ---------------------------------------------------------------------------

function escapeXml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function render(name, diagram, theme) {
  const t = THEMES[theme];
  const { width, height } = diagram;
  const tree = el(
    'div',
    {
      display: 'flex',
      position: 'relative',
      width,
      height,
      backgroundColor: t.canvas,
      border: `1px solid ${t.canvasStroke}`,
      borderRadius: 12,
    },
    diagram.build(t),
  );
  const svg = await satori(tree, { width, height, fonts: FONTS });
  // Label the SVG for anyone who opens the file directly. On the page, the
  // <img> alt text is what screen readers announce.
  return svg.replace(/^<svg ([^>]*)>/, (_, attrs) => `<svg ${attrs} role="img"><title>${escapeXml(diagram.title)}</title>`);
}

async function main() {
  const only = process.argv.slice(2);
  const names = only.length ? only : Object.keys(DIAGRAMS);
  for (const name of names) {
    const diagram = DIAGRAMS[name];
    if (!diagram) {
      console.error(`Unknown diagram: ${name}. Known: ${Object.keys(DIAGRAMS).join(', ')}`);
      process.exitCode = 1;
      continue;
    }
    for (const theme of ['light', 'dark']) {
      const file = path.join(OUT_DIR, theme === 'light' ? `${name}.svg` : `${name}-dark.svg`);
      fs.writeFileSync(file, `${await render(name, diagram, theme)}\n`);
      console.log(`wrote ${path.relative(ROOT, file)}`);
    }
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { DIAGRAMS, THEMES, render };
