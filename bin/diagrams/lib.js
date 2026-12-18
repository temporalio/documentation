/**
 * Shared renderer for the generated architecture diagrams in static/diagrams/.
 *
 * Diagram definitions live in ./definitions/, one file per diagram. This module
 * holds what they share: fonts, the light and dark color themes, the drawing
 * helpers, and render(). See readme/UTILITIES.md#generate-diagrams.
 *
 * Satori renders labels as glyph outlines: an SVG loaded through <img> can't
 * use the site's web fonts, so outlined text is the only way the labels render
 * in Aeonik and Inter for every reader. The page supplies the text for screen
 * readers through the image's alt text.
 */
const fs = require('fs');
const path = require('path');
const satori = require('satori').default;

const ROOT = path.resolve(__dirname, '../..');
const FONTS_DIR = path.join(ROOT, 'src/fonts');

let fonts;
function loadFonts() {
  if (!fonts) {
    fonts = [
      { name: 'Aeonik', file: 'Aeonik/Aeonik-Light.woff', weight: 300 },
      { name: 'Inter', file: 'Inter/Inter-Regular.ttf', weight: 400 },
      { name: 'Noto Sans Mono', file: 'Noto Sans Mono/NotoSansMono-Regular.ttf', weight: 400 },
    ].map(({ name, file, weight }) => ({
      name,
      data: fs.readFileSync(path.join(FONTS_DIR, file)),
      weight,
      style: 'normal',
    }));
  }
  return fonts;
}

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
    line: '#5e63d3',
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
    line: '#8b8fe0',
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
const STROKE = 1.5;

function el(type, style, children) {
  return { type, props: { style, children } };
}

function abs(x, y, w, h, style = {}, children) {
  return el('div', { position: 'absolute', left: x, top: y, width: w, height: h, display: 'flex', ...style }, children);
}

function centered(x, y, w, h, content, style = {}) {
  return abs(x, y, w, h, { alignItems: 'center', justifyContent: 'center', ...style }, content);
}

function label(lines, { font = 'Inter', size = 18, weight = 400, color, mono = false }) {
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      fontFamily: mono ? 'Noto Sans Mono' : font,
      fontSize: size,
      fontWeight: mono ? 400 : weight,
      color,
      lineHeight: 1.2,
      letterSpacing: mono ? 1.5 : 0,
      textAlign: 'center',
    },
    lines.map((line) => el('div', { display: 'flex' }, line)),
  );
}

/**
 * Returns the drawing helpers for one theme and canvas. Every helper returns an
 * array of elements, absolutely positioned on the canvas; a definition's
 * build() spreads them into one list. Later elements paint over earlier ones,
 * so draw connectors before the boxes they join.
 */
function helpers(t, canvas) {
  const border = (color) => `${STROKE}px solid ${color}`;

  return {
    /**
     * The Temporal Service panel. `stack` shows replicated copies behind it.
     * With titleAt: 'middle' the title is centered in an otherwise empty panel.
     */
    panel({ x, y, w, h, title, stack = false, titleAlign = 'center', titleAt = 'top' }) {
      const parts = [];
      if (stack) {
        for (const n of [2, 1]) {
          const o = n * PANEL_STACK_OFFSET;
          parts.push(abs(x - o, y - o, w, h, { backgroundColor: t.panelBack, border: border(t.panelStroke) }));
        }
      }
      parts.push(abs(x, y, w, h, { backgroundColor: t.panel, border: border(t.panelStroke) }));
      const titleStyle = titleAlign === 'left' ? { justifyContent: 'flex-start', paddingLeft: 30 } : {};
      const titleY = titleAt === 'middle' ? y + (h - 44) / 2 : y + 24;
      parts.push(
        centered(x, titleY, w, 44, label([title], { font: 'Aeonik', size: 30, weight: 300, color: t.text }), titleStyle),
      );
      return parts;
    },

    /**
     * A dashed region with an uppercase monospace label, like "YOUR APPLICATION"
     * in the reference. `filled` gives it the panel color, to set it apart from
     * a region drawn around it.
     */
    region({ x, y, w, h, title, titleAlign = 'center', filled = false }) {
      const titleStyle = titleAlign === 'left' ? { justifyContent: 'flex-start', paddingLeft: 20 } : {};
      return [
        abs(x, y, w, h, { border: `${STROKE}px dashed ${t.accent}`, ...(filled ? { backgroundColor: t.panel } : {}) }),
        centered(x, y + 12, w, 24, label([title.toUpperCase()], { mono: true, size: 15, color: t.accent }), titleStyle),
      ];
    },

    /**
     * A service box. `stack` draws copies behind it to show it scales
     * horizontally. `focus` fills it in the accent color to mark the service a
     * diagram is about. With labelAt: 'top' it works as a container: place
     * boxes inside it below the label.
     */
    box({ x, y, w, h, lines, stack = false, focus = false, labelAt = 'center' }) {
      const fill = focus ? t.focus : t.box;
      const stroke = focus ? t.focusStroke : t.boxStroke;
      const parts = [];
      if (stack) {
        for (const n of [2, 1]) {
          const o = n * STACK_OFFSET;
          parts.push(abs(x - o, y - o, w, h, { backgroundColor: fill, border: border(stroke) }));
        }
      }
      const text = label(lines, { color: focus ? t.focusText : t.text });
      const style = { backgroundColor: fill, border: border(stroke) };
      if (labelAt === 'top') {
        parts.push(abs(x, y, w, h, style), centered(x, y + 14, w, 28, text));
      } else {
        parts.push(centered(x, y, w, h, text, style));
      }
      return parts;
    },

    /**
     * A database cylinder. With labelAt: 'bottom' it works as a container:
     * place boxes inside its body and the label sits under them.
     */
    cylinder({ x, y, w, h, lines, ry = 14, labelAt = 'center' }) {
      const l = STROKE / 2;
      const r = w - STROKE / 2;
      const top = ry + STROKE / 2;
      const bottom = h - ry - STROKE / 2;
      const body = `M ${l} ${top} L ${l} ${bottom} A ${w / 2 - l} ${ry} 0 0 0 ${r} ${bottom} L ${r} ${top}`;
      const svg = {
        type: 'svg',
        props: {
          width: w,
          height: h,
          viewBox: `0 0 ${w} ${h}`,
          children: [
            { type: 'path', props: { d: body, fill: t.box, stroke: t.boxStroke, strokeWidth: STROKE } },
            {
              type: 'ellipse',
              props: { cx: w / 2, cy: top, rx: w / 2 - l, ry, fill: t.box, stroke: t.boxStroke, strokeWidth: STROKE },
            },
          ],
        },
      };
      const text = label(lines, { color: t.text });
      const labelBox =
        labelAt === 'bottom'
          ? centered(x, y + h - ry - 44, w, 32, text)
          : centered(x, y + ry * 2, w, h - ry * 2, text);
      return [abs(x, y, w, h, {}, svg), labelBox];
    },

    /** Lines between components. Each path is a list of [x, y] points. */
    connectors(paths) {
      const children = paths.map((points) => ({
        type: 'path',
        props: {
          d: points.map(([px, py], i) => `${i ? 'L' : 'M'} ${px} ${py}`).join(' '),
          fill: 'none',
          stroke: t.line,
          strokeWidth: STROKE,
        },
      }));
      const svg = {
        type: 'svg',
        props: { width: canvas.width, height: canvas.height, viewBox: `0 0 ${canvas.width} ${canvas.height}`, children },
      };
      return [abs(0, 0, canvas.width, canvas.height, {}, svg)];
    },

    /** A short line of explanatory text. */
    note({ x, y, w, h = 24, text }) {
      return [centered(x, y, w, h, label([text], { size: 16, color: t.muted }))];
    },

    /** A legend entry: a small stacked icon followed by a description. */
    legendItem({ x, y, kind = 'box', text }) {
      const parts = [];
      const fill = kind === 'panel' ? t.panelBack : t.box;
      const stroke = kind === 'panel' ? t.panelStroke : t.boxStroke;
      for (const n of [2, 1, 0]) {
        const o = n * 4;
        const front = n === 0 && kind === 'panel';
        parts.push(abs(x + 8 - o, y + 8 - o, 30, 20, { backgroundColor: front ? t.panel : fill, border: border(stroke) }));
      }
      parts.push(abs(x + 52, y, 260, 28, { alignItems: 'center' }, label([text], { size: 16, color: t.muted })));
      return parts;
    },
  };
}

function escapeXml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Renders one definition in one theme and returns the SVG source.
 * `source` is the definition's path, recorded in a comment in the SVG.
 */
async function render(definition, theme, source) {
  const t = THEMES[theme];
  const { width, height } = definition;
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
    definition.build(helpers(t, { width, height })),
  );
  const svg = await satori(tree, { width, height, fonts: loadFonts() });
  const header =
    `<title>${escapeXml(definition.title)}</title>` +
    `<!-- Generated from ${source} by yarn generate:diagrams. Edit that file and regenerate; don't edit this SVG. -->`;
  return `${svg.replace(/^<svg ([^>]*)>/, (_, attrs) => `<svg ${attrs} role="img">${header}`)}\n`;
}

module.exports = { THEMES, render };
