// Shown in "The Temporal Server" on
// docs/encyclopedia/architecture/temporal-architecture.mdx.
// Run `yarn generate:diagrams temporal-server-internals` after editing.
module.exports = {
  title: 'Temporal Server: the Frontend Service routes requests to the backend services, which use the database',
  width: 840,
  height: 654,
  build({ panel, region, box, cylinder, connectors }) {
    const p = { x: 40, y: 40, w: 760, h: 574 };
    const reg = { x: 70, y: 128, w: 700, h: 306 };
    const innerX = reg.x + 30;
    const innerW = reg.w - 60;
    const fe = { x: innerX, y: reg.y + 60, w: innerW, h: 64 };
    const feCx = fe.x + fe.w / 2;
    const busY = fe.y + fe.h + 32;
    const rowY = busY + 32;
    const rowH = 88;
    const cw = 180;
    const gap = (innerW - 3 * cw) / 2;
    const col = (i) => innerX + i * (cw + gap);

    const cylW = 180;
    const cylGap = 60;
    const cylX0 = p.x + (p.w - 2 * cylW - cylGap) / 2;
    const cylY = reg.y + reg.h + 40;
    const cylX = [cylX0, cylX0 + cylW + cylGap];

    return [
      ...panel({ ...p, title: 'Temporal Service' }),
      ...region({ ...reg, title: 'Temporal Server' }),
      ...connectors([
        [
          [feCx, fe.y + fe.h],
          [feCx, busY],
        ],
        [
          [col(0) + cw / 2, busY],
          [col(2) + cw / 2, busY],
        ],
        ...[0, 1, 2].map((i) => [
          [col(i) + cw / 2, busY],
          [col(i) + cw / 2, rowY],
        ]),
        ...cylX.map((x) => [
          [x + cylW / 2, reg.y + reg.h],
          [x + cylW / 2, cylY],
        ]),
      ]),
      ...box({ ...fe, lines: ['Frontend Service'] }),
      ...box({ x: col(0), y: rowY, w: cw, h: rowH, lines: ['History', 'Service'] }),
      ...box({ x: col(1), y: rowY, w: cw, h: rowH, lines: ['Matching', 'Service'] }),
      ...box({ x: col(2), y: rowY, w: cw, h: rowH, lines: ['Worker', 'Service'] }),
      ...cylinder({ x: cylX[0], y: cylY, w: cylW, h: 100, lines: ['Database'] }),
      ...cylinder({ x: cylX[1], y: cylY, w: cylW, h: 100, lines: ['Elasticsearch', '(optional)'] }),
    ];
  },
};
