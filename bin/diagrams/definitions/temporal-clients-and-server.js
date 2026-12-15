// Shown in the Client section of
// docs/encyclopedia/architecture/how-temporal-works.mdx.
// Run `yarn generate:diagrams temporal-clients-and-server` after editing.
module.exports = {
  title: 'Temporal Client: your application calls the Temporal Server through its Frontend Service',
  width: 940,
  height: 360,
  build({ panel, region, box, connectors, note }) {
    const cy = 200;
    const app = { x: 40, y: cy - 90, w: 260, h: 180 };
    const client = { x: 70, y: cy - 30, w: 200, h: 80 };
    const p = { x: 420, y: 40, w: 480, h: 280 };
    const reg = { x: 450, y: 120, w: 420, h: 170 };
    const fe = { x: 500, y: cy - 30, w: 320, h: 80 };
    const lineY = client.y + client.h / 2;

    return [
      ...region({ ...app, title: 'Your application' }),
      ...panel({ ...p, title: 'Temporal Service' }),
      ...region({ ...reg, title: 'Temporal Server' }),
      ...connectors([
        [
          [client.x + client.w, lineY],
          [fe.x, lineY],
        ],
      ]),
      ...note({ x: app.x + app.w, y: lineY - 32, w: p.x - app.x - app.w, text: 'gRPC' }),
      ...box({ ...client, lines: ['Temporal Client'], focus: true }),
      ...box({ ...fe, lines: ['Frontend Service'] }),
    ];
  },
};
