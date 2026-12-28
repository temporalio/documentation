// Layout and typography for every Mermaid diagram on the site, passed to Pele
// by plugins/pele/remarkPlugin.js as its `config`. Pele reads these under
// Mermaid's own option names. Colors are not set here: they come from CSS
// variables in src/css/custom.css, so light and dark mode share one render.
//
// fontFamily must match the font that plugins/pele/font-metrics.json was
// measured from (scripts/generate-diagram-font-metrics.mjs), or labels won't
// fit the boxes sized for them.
module.exports = {
  fontFamily: '"Aeonik", -apple-system, BlinkMacSystemFont, sans-serif',
  flowchart: {
    padding: 14,
    nodeSpacing: 45,
    rankSpacing: 60,
    curve: 'basis',
  },
  sequence: {
    actorMargin: 60,
    messageMargin: 40,
    boxMargin: 12,
    noteMargin: 12,
    // Draw participants once, at the top, not again at the bottom.
    mirrorActors: false,
  },
  state: {
    padding: 14,
  },
};
