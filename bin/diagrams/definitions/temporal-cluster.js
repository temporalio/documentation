// Shown on docs/encyclopedia/temporal-service/temporal-service.mdx.
// Run `yarn generate:diagrams temporal-cluster` after editing.
module.exports = {
  title: 'A Temporal Service: the Temporal Server and its database',
  width: 840,
  height: 730,
  build({ panel, region, box, cylinder, legendItem }) {
    const p = { x: 114, y: 68, w: 640, h: 560 };
    const reg = { x: p.x + 30, y: p.y + 88, w: 580, h: 296 };
    const innerX = reg.x + 38;
    const innerW = reg.w - 38 - 30;
    const fe = { x: innerX, y: reg.y + 64, w: innerW, h: 64 };
    const rowY = fe.y + fe.h + 40;
    const cw = 152;
    const gap = (innerW - 3 * cw) / 2;
    const db = { w: 200, h: 112 };

    return [
      ...panel({ ...p, title: 'Temporal Service', stack: true }),
      ...region({ ...reg, title: 'Temporal Server' }),
      ...box({ ...fe, lines: ['Frontend Service'], stack: true }),
      ...box({ x: innerX, y: rowY, w: cw, h: 96, lines: ['History', 'Service'], stack: true }),
      ...box({ x: innerX + cw + gap, y: rowY, w: cw, h: 96, lines: ['Matching', 'Service'], stack: true }),
      ...box({ x: innerX + 2 * (cw + gap), y: rowY, w: cw, h: 96, lines: ['Worker', 'Service'], stack: true }),
      ...cylinder({ x: p.x + (p.w - db.w) / 2, y: reg.y + reg.h + 32, ...db, lines: ['Database'] }),
      ...legendItem({ x: 140, y: 664, kind: 'box', text: 'Horizontally scalable' }),
      ...legendItem({ x: 460, y: 664, kind: 'panel', text: 'Multi-Cluster Replication' }),
    ];
  },
};
