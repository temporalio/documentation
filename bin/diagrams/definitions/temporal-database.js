// Shown on docs/encyclopedia/temporal-service/persistence.mdx.
// Run `yarn generate:diagrams temporal-database` after editing.
//
// The stores match the data types listed on that page. The History Service and
// Matching Service diagrams use the same store names.
module.exports = {
  title: 'Persistence: the stores in a Temporal Service database',
  width: 1060,
  height: 544,
  build({ panel, cylinder, box, connectors, note }) {
    const p = { x: 40, y: 40, w: 980, h: 412 };
    const db = { x: p.x + 40, y: p.y + 92, w: 900, h: 280 };
    const stores = [
      ['Tasks Store'],
      ['Workflow', 'Execution', 'Mutable State'],
      ['Workflow', 'Execution', 'Event History'],
      ['Namespace', 'Metadata'],
      ['Visibility', 'Store'],
    ];
    const sw = 150;
    const pad = 36;
    const gap = (db.w - 2 * pad - stores.length * sw) / (stores.length - 1);
    const cx = p.x + p.w / 2;

    return [
      ...panel({ ...p, title: 'Temporal Service' }),
      ...connectors([
        [
          [cx, db.y + db.h],
          [cx, p.y + p.h + 22],
        ],
      ]),
      ...cylinder({ ...db, ry: 24, labelAt: 'bottom', lines: ['Database'] }),
      ...stores.flatMap((lines, i) =>
        box({ x: db.x + pad + i * (sw + gap), y: db.y + 72, w: sw, h: 120, lines }),
      ),
      ...note({ x: p.x, y: p.y + p.h + 28, w: p.w, text: 'Cassandra, MySQL, and PostgreSQL are supported. SQLite is for development and testing only.' }),
    ];
  },
};
