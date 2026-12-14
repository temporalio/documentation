// Shown in "Application structure recap" on
// docs/encyclopedia/architecture/temporal-architecture.mdx.
// Run `yarn generate:diagrams your-environment-and-temporal-service` after editing.
module.exports = {
  title: 'Your environment: your application connects to the Temporal Service through the Temporal SDK',
  width: 1060,
  height: 460,
  build({ panel, region, box, connectors }) {
    const env = { x: 40, y: 40, w: 620, h: 380 };
    const app = { x: 70, y: 88, w: 560, h: 302 };
    const top = app.y + 48;
    const bottom = app.y + app.h - 30;
    const wf = { x: 100, y: top, w: 200, h: bottom - top };
    const act = { x: wf.x + 20, w: wf.w - 40, h: 60 };
    const wk = { x: 330, w: 140, h: 60 };
    const wkGap = (bottom - top - 3 * wk.h) / 2;
    const sdk = { x: 500, y: top, w: 100, h: bottom - top };
    const cy = sdk.y + sdk.h / 2;
    const svc = { x: 720, y: cy - 80, w: 300, h: 160 };

    return [
      ...region({ ...env, title: 'Your environment' }),
      ...region({ ...app, title: 'Your application', filled: true }),
      ...connectors([
        [
          [sdk.x + sdk.w, cy],
          [svc.x, cy],
        ],
      ]),
      ...box({ ...wf, lines: ['Workflow'], labelAt: 'top' }),
      ...box({ ...act, y: wf.y + 60, lines: ['Activity'] }),
      ...box({ ...act, y: wf.y + 60 + act.h + 24, lines: ['Activity'] }),
      ...['Worker 1', 'Worker 2', 'Worker N'].flatMap((name, i) =>
        box({ ...wk, y: top + i * (wk.h + wkGap), lines: [name] }),
      ),
      ...box({ ...sdk, lines: ['Temporal', 'SDK'], focus: true }),
      ...panel({ ...svc, title: 'Temporal Service', titleAt: 'middle' }),
    ];
  },
};
