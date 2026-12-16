// Shown in the History Service section of
// docs/encyclopedia/temporal-service/temporal-server.mdx.
// Run `yarn generate:diagrams temporal-history-service` after editing.
//
// The store names match the Persistence diagram (temporal-database.js).
module.exports = {
  title: 'History Service: how it connects to the other services and to the database',
  width: 900,
  height: 870,
  build({ panel, region, box, cylinder, connectors, legendItem }) {
    const p = { x: 40, y: 40, w: 820, h: 744 };
    const reg = { x: 70, y: 128, w: 760, h: 334 };
    const cw = 170;
    const cols = [100, 365, 630];
    const fe = { x: cols[1], y: reg.y + 60, w: cw, h: 90 };
    const rowY = fe.y + fe.h + 50;
    const rowH = 100;
    const midY = rowY + rowH / 2;
    const hx = cols[1] + cw / 2;

    const db = { x: reg.x, y: reg.y + reg.h + 30, w: reg.w, h: 262 };
    const stores = [
      ['Workflow', 'Execution', 'Event History'],
      ['Workflow', 'Execution', 'Mutable State'],
      ['Tasks Store'],
    ];
    const sw = 190;
    const sx = [hx - sw / 2 - 45 - sw, hx - sw / 2, hx + sw / 2 + 45];
    const sy = db.y + 72;
    const busY = db.y + 56;

    return [
      ...panel({ ...p, title: 'Temporal Service' }),
      ...region({ ...reg, title: 'Temporal Server' }),
      ...cylinder({ ...db, ry: 24, labelAt: 'bottom', lines: ['Database'] }),
      ...connectors([
        [
          [hx, fe.y + fe.h],
          [hx, rowY],
        ],
        [
          [cols[0] + cw, midY],
          [cols[1], midY],
        ],
        [
          [cols[1] + cw, midY],
          [cols[2], midY],
        ],
        [
          [hx, rowY + rowH],
          [hx, busY],
        ],
        [
          [sx[0] + sw / 2, busY],
          [sx[2] + sw / 2, busY],
        ],
        ...sx.map((x) => [
          [x + sw / 2, busY],
          [x + sw / 2, sy],
        ]),
      ]),
      ...box({ ...fe, lines: ['Frontend', 'Service'] }),
      ...box({ x: cols[0], y: rowY, w: cw, h: rowH, lines: ['Matching', 'Service'] }),
      ...box({ x: cols[1], y: rowY, w: cw, h: rowH, lines: ['History', 'Service'], stack: true, focus: true }),
      ...cylinder({ x: cols[2], y: rowY, w: cw, h: rowH, lines: ['Elasticsearch'] }),
      ...stores.flatMap((lines, i) => box({ x: sx[i], y: sy, w: sw, h: 110, lines })),
      ...legendItem({ x: 340, y: 820, text: 'Horizontally scalable' }),
    ];
  },
};
