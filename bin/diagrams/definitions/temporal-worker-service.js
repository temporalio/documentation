// Shown in the Worker Service section of
// docs/encyclopedia/temporal-service/temporal-server.mdx.
// Run `yarn generate:diagrams temporal-worker-service` after editing.
module.exports = {
  title: 'Worker Service: it talks to the Frontend Service',
  width: 600,
  height: 580,
  build({ panel, region, box, connectors, legendItem }) {
    const p = { x: 40, y: 40, w: 520, h: 452 };
    const reg = { x: 70, y: 128, w: 460, h: 334 };
    const b = { x: 200, w: 200 };
    const fe = { ...b, y: reg.y + 60, h: 90 };
    const wk = { ...b, y: fe.y + fe.h + 50, h: 100 };
    const cx = b.x + b.w / 2;

    return [
      ...panel({ ...p, title: 'Temporal Service' }),
      ...region({ ...reg, title: 'Temporal Server' }),
      ...connectors([
        [
          [cx, fe.y + fe.h],
          [cx, wk.y],
        ],
      ]),
      ...box({ ...fe, lines: ['Frontend', 'Service'] }),
      ...box({ ...wk, lines: ['Worker', 'Service'], stack: true, focus: true }),
      ...legendItem({ x: 190, y: 528, text: 'Horizontally scalable' }),
    ];
  },
};
