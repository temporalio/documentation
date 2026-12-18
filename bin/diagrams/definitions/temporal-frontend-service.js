// Shown in the Frontend Service section of
// docs/encyclopedia/temporal-service/temporal-server.mdx.
// Run `yarn generate:diagrams temporal-frontend-service` after editing.
module.exports = {
  title: 'Frontend Service: clients call the Frontend Service, which routes to the other services',
  width: 1040,
  height: 664,
  build({ panel, region, box, cylinder, connectors }) {
    const p = { x: 40, y: 180, w: 960, h: 444 };
    const reg = { x: 240, y: p.y + 88, w: 730, h: 326 };
    const innerX = reg.x + 30;
    const innerW = reg.w - 60;
    const fe = { x: innerX, y: reg.y + 60, w: innerW, h: 72 };
    const feCx = fe.x + fe.w / 2;

    // Bottom row: Database sits outside the Temporal Server, in the Temporal Service.
    const rowY = reg.y + 196;
    const rowH = 100;
    const cw = 152;
    const gap = (innerW - 4 * cw) / 3;
    const col = (i) => innerX + i * (cw + gap);
    const db = { x: p.x + 30, y: rowY, w: 140, h: rowH };
    const targets = [db.x + db.w / 2, ...[0, 1, 2, 3].map((i) => col(i) + cw / 2)];
    const busY = fe.y + fe.h + 32;

    // Clients above the Temporal Service, centered on the Frontend Service.
    const clients = [['Temporal CLI'], ['Web UI'], ['Worker', 'Processes'], ['SDK Client', 'instances']];
    const kw = 150;
    const kgap = 24;
    const kx0 = feCx - (clients.length * kw + (clients.length - 1) * kgap) / 2;
    const kx = (i) => kx0 + i * (kw + kgap);
    const ky = 40;
    const kh = 80;
    const clientBusY = ky + kh + 28;

    return [
      ...panel({ ...p, title: 'Temporal Service', titleAlign: 'left' }),
      // Left-aligned labels keep them clear of the line from the clients.
      ...region({ ...reg, title: 'Temporal Server', titleAlign: 'left' }),
      ...connectors([
        ...clients.map((_, i) => [
          [kx(i) + kw / 2, ky + kh],
          [kx(i) + kw / 2, clientBusY],
        ]),
        [
          [kx(0) + kw / 2, clientBusY],
          [kx(clients.length - 1) + kw / 2, clientBusY],
        ],
        [
          [feCx, clientBusY],
          [feCx, fe.y],
        ],
        [
          [feCx, fe.y + fe.h],
          [feCx, busY],
        ],
        [
          [targets[0], busY],
          [targets[targets.length - 1], busY],
        ],
        ...targets.map((x) => [
          [x, busY],
          [x, rowY],
        ]),
      ]),
      ...clients.flatMap((lines, i) => box({ x: kx(i), y: ky, w: kw, h: kh, lines })),
      ...box({ ...fe, lines: ['Frontend Service'], focus: true }),
      ...cylinder({ ...db, lines: ['Database'] }),
      ...box({ x: col(0), y: rowY, w: cw, h: rowH, lines: ['Matching', 'Service'] }),
      ...box({ x: col(1), y: rowY, w: cw, h: rowH, lines: ['Worker', 'Service'] }),
      ...box({ x: col(2), y: rowY, w: cw, h: rowH, lines: ['History', 'Service'] }),
      ...cylinder({ x: col(3), y: rowY, w: cw, h: rowH, lines: ['Elasticsearch', '(optional)'] }),
    ];
  },
};
