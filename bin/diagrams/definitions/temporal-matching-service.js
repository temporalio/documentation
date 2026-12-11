// Shown in the Matching Service section of
// docs/encyclopedia/temporal-service/temporal-server.mdx.
// Run `yarn generate:diagrams temporal-matching-service` after editing.
//
// The store name matches the Persistence diagram (temporal-database.js).
module.exports = {
  title: 'Matching Service: how it connects to the other services and to the Tasks Store',
  width: 760,
  height: 870,
  build({ panel, region, box, cylinder, connectors, legendItem }) {
    const p = { x: 40, y: 40, w: 680, h: 744 };
    const reg = { x: 70, y: 128, w: 620, h: 334 };
    const cw = 180;
    const hx = 120;
    const mx = 440;
    const mcx = mx + cw / 2;
    const fe = { x: mx, y: reg.y + 60, w: cw, h: 90 };
    const rowY = fe.y + fe.h + 50;
    const rowH = 100;
    const db = { x: reg.x, y: reg.y + reg.h + 30, w: reg.w, h: 262 };
    const store = { x: mx, y: db.y + 72, w: cw, h: 110 };

    return [
      ...panel({ ...p, title: 'Temporal Service' }),
      ...region({ ...reg, title: 'Temporal Server' }),
      ...cylinder({ ...db, ry: 24, labelAt: 'bottom', lines: ['Database'] }),
      ...connectors([
        [
          [mcx, fe.y + fe.h],
          [mcx, rowY],
        ],
        [
          [hx + cw, rowY + rowH / 2],
          [mx, rowY + rowH / 2],
        ],
        [
          [mcx, rowY + rowH],
          [mcx, store.y],
        ],
      ]),
      ...box({ ...fe, lines: ['Frontend', 'Service'] }),
      ...box({ x: hx, y: rowY, w: cw, h: rowH, lines: ['History', 'Service'] }),
      ...box({ x: mx, y: rowY, w: cw, h: rowH, lines: ['Matching', 'Service'], stack: true, focus: true }),
      ...box({ ...store, lines: ['Tasks Store'] }),
      ...legendItem({ x: 270, y: 820, text: 'Horizontally scalable' }),
    ];
  },
};
