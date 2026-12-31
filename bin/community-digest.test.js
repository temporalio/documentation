const test = require('node:test');
const assert = require('node:assert');
const { forumTopicsInWindow, sortItems, toMarkdown } = require('./community-digest');

const SINCE = Date.parse('2026-12-13T00:00:00Z');

test('keeps topics active in the window, including pinned ones out of order', () => {
  const topics = [
    { id: 1, slug: 'welcome', title: 'Welcome', pinned: true, created_at: '2022-01-01T00:00:00Z', last_posted_at: '2026-11-01T00:00:00Z', posts_count: 7 },
    { id: 2, slug: 'new-q', title: 'New question', created_at: '2026-12-13T05:00:00Z', last_posted_at: '2026-12-13T05:00:00Z', posts_count: 1 },
    { id: 3, slug: 'old-q', title: 'Old question', created_at: '2026-10-01T00:00:00Z', last_posted_at: '2026-12-13T06:00:00Z', posts_count: 4 },
    { id: 4, slug: 'stale', title: 'Stale', created_at: '2026-10-01T00:00:00Z', last_posted_at: '2026-12-01T00:00:00Z', posts_count: 2 },
  ];
  assert.deepStrictEqual(forumTopicsInWindow(topics, SINCE), [
    { title: 'New question', url: 'https://community.temporal.io/t/new-q/2', isNew: true, replies: 0 },
    { title: 'Old question', url: 'https://community.temporal.io/t/old-q/3', isNew: false, replies: 3 },
  ]);
});

test('sortItems puts unanswered first, then new', () => {
  const items = [
    { title: 'a', replies: 2, isNew: false },
    { title: 'b', replies: 0, isNew: false },
    { title: 'c', replies: 1, isNew: true },
    { title: 'd', replies: 0, isNew: true },
  ];
  assert.deepStrictEqual(sortItems(items).map((i) => i.title), ['d', 'b', 'c', 'a']);
});

test('report links each topic and escapes brackets and mentions in titles', () => {
  const md = toMarkdown({
    hours: 24,
    topics: [
      { title: 'Why [bug] @someone', url: 'https://f/1', isNew: true, replies: 0 },
      { title: 'Answered', url: 'https://f/2', isNew: false, replies: 1 },
    ],
  });
  assert.match(md, /2 active, 1 with no replies\./);
  assert.match(md, /- \[Why \\\[bug\\\] @​someone\]\(https:\/\/f\/1\) \(new, \*\*no replies\*\*\)/);
  assert.match(md, /- \[Answered\]\(https:\/\/f\/2\) \(updated, 1 reply\)/);
});

test('an empty window says so', () => {
  assert.match(toMarkdown({ hours: 24, topics: [] }), /0 active, 0 with no replies\.\n\nNothing in this window\./);
});
