#!/usr/bin/env node
// Nightly digest of community forum conversations. Lists topics on
// community.temporal.io that had activity in the lookback window, as a Markdown
// report. The Community digest workflow opens a GitHub issue with it.
//
// The forum is read through the public Discourse JSON API (/latest.json), which
// needs no auth.
//
// Environment:
//   LOOKBACK_HOURS        Window to report on. Default 24.
//   GITHUB_STEP_SUMMARY   Set by GitHub Actions; the report is also written
//                         there.
//   GITHUB_OUTPUT         Set by GitHub Actions; receives `count`, the number
//                         of active topics, so the workflow can skip an empty
//                         report.
//
// Usage: node bin/community-digest.js [--out report.md]
//   Prints the report, and also writes it to the --out file when given.

const fs = require('node:fs');

const FORUM_ORIGIN = 'https://community.temporal.io';
const USER_AGENT = 'temporal-docs-community-digest';
const HOUR_MS = 60 * 60 * 1000;
// Forum pages to read at most. Each page holds 30 topics, sorted by activity.
const MAX_FORUM_PAGES = 10;

async function getJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  return res.json();
}

function forumTopicsInWindow(topics, sinceMs) {
  // Pinned topics sort first regardless of activity, so filter every topic by
  // its own timestamp instead of stopping at the first old one.
  return topics
    .filter((t) => Date.parse(t.last_posted_at || t.created_at) >= sinceMs)
    .map((t) => ({
      title: t.title,
      url: `${FORUM_ORIGIN}/t/${t.slug}/${t.id}`,
      isNew: Date.parse(t.created_at) >= sinceMs,
      replies: Math.max(0, (t.posts_count || 1) - 1),
    }));
}

async function fetchForum(sinceMs) {
  const found = [];
  for (let page = 0; page < MAX_FORUM_PAGES; page++) {
    const data = await getJson(`${FORUM_ORIGIN}/latest.json?order=activity&page=${page}`);
    const topics = data.topic_list?.topics || [];
    found.push(...forumTopicsInWindow(topics, sinceMs));
    const unpinned = topics.filter((t) => !t.pinned);
    const oldest = unpinned[unpinned.length - 1];
    const reachedEnd = !data.topic_list?.more_topics_url || topics.length === 0;
    if (reachedEnd || (oldest && Date.parse(oldest.last_posted_at) < sinceMs)) break;
  }
  return found;
}

// Unanswered first, then new, so the topics that need someone come first.
function sortItems(items) {
  return [...items].sort((a, b) => (b.replies === 0) - (a.replies === 0) || b.isNew - a.isNew);
}

// Keep a forum title from breaking the Markdown link or mentioning anyone.
const escapeTitle = (s) => s.replace(/([\\[\]])/g, '\\$1').replace(/@/g, '@\u200b');

function line(item) {
  const status = item.replies === 0 ? '**no replies**' : `${item.replies} ${item.replies === 1 ? 'reply' : 'replies'}`;
  return `- [${escapeTitle(item.title)}](${item.url}) (${item.isNew ? 'new' : 'updated'}, ${status})`;
}

function toMarkdown({ hours, topics }) {
  const open = topics.filter((t) => t.replies === 0).length;
  const summary = `Topics with activity on [community.temporal.io](${FORUM_ORIGIN}) in the last ${hours} hours: ${topics.length} active, ${open} with no replies.`;
  return [summary, '', ...(topics.length ? sortItems(topics).map(line) : ['Nothing in this window.'])].join('\n');
}

async function main() {
  const outIndex = process.argv.indexOf('--out');
  const outFile = outIndex === -1 ? undefined : process.argv[outIndex + 1];
  const hours = Number(process.env.LOOKBACK_HOURS || 24);
  if (!Number.isFinite(hours) || hours <= 0) {
    throw new Error(`LOOKBACK_HOURS must be a positive number, got ${process.env.LOOKBACK_HOURS}`);
  }
  const topics = await fetchForum(Date.now() - hours * HOUR_MS);
  const markdown = toMarkdown({ hours, topics });

  console.log(markdown);
  if (outFile) fs.writeFileSync(outFile, `${markdown}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `count=${topics.length}\n`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { forumTopicsInWindow, sortItems, toMarkdown };
