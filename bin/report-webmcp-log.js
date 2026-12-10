#!/usr/bin/env node
// Counts WebMCP tool calls on docs pages from the /api/webmcp-log records in the
// private Blob store, and prints a Markdown report. Records hold only the tool
// name, whether the call succeeded, the page path, and the deployment. See
// readme/WEBMCP.md#measuring-use.
//
// Usage:
//   BLOB_READ_WRITE_TOKEN=... node bin/report-webmcp-log.js [options]
//
// Options:
//   --since YYYY-MM-DD   First day to include (UTC). Default: 14 days before --until.
//   --until YYYY-MM-DD   Last day to include (UTC). Default: today.
//   --include-preview    Also count preview and development deployments.
//   --top N              Rows in the pages table. Default: 15.
const { daysBetween, readRecords } = require('./report-retrieve-log');

function parseArgs(argv) {
  const opts = { top: 15 };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--since') opts.since = argv[++i];
    else if (arg === '--until') opts.until = argv[++i];
    else if (arg === '--top') opts.top = Number.parseInt(argv[++i], 10);
    else if (arg === '--include-preview') opts.includePreview = true;
    else throw new Error(`Unknown option: ${arg}`);
  }
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  opts.until ??= new Date().toISOString().slice(0, 10);
  if (!opts.since) {
    const d = new Date(`${opts.until}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 13);
    opts.since = d.toISOString().slice(0, 10);
  }
  if (!isDay(opts.since) || !isDay(opts.until)) throw new Error('--since and --until take YYYY-MM-DD.');
  if (opts.since > opts.until) throw new Error('--since is after --until.');
  if (!Number.isInteger(opts.top) || opts.top < 1) throw new Error('--top takes a positive number.');
  return opts;
}

function summarize(records, { includePreview = false } = {}) {
  const counted = records.filter((r) => includePreview || r.deployment === 'production');
  const byTool = new Map();
  const byDay = new Map();
  const byPage = new Map();
  for (const r of counted) {
    const tool = byTool.get(r.tool) || { calls: 0, failed: 0 };
    tool.calls += 1;
    if (!r.ok) tool.failed += 1;
    byTool.set(r.tool, tool);
    const day = (r.ts || '').slice(0, 10);
    byDay.set(day, (byDay.get(day) || 0) + 1);
    if (r.page) byPage.set(r.page, (byPage.get(r.page) || 0) + 1);
  }
  const desc = (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]));
  return {
    total: counted.length,
    skipped: records.length - counted.length,
    tools: [...byTool.entries()].sort((a, b) => b[1].calls - a[1].calls || a[0].localeCompare(b[0])),
    days: [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    pages: [...byPage.entries()].sort(desc),
  };
}

function renderMarkdown(summary, opts) {
  const lines = [`# WebMCP tool calls, ${opts.since} to ${opts.until}`, ''];
  const scope = opts.includePreview ? 'all deployments' : 'production only';
  lines.push(`${summary.total} calls (${scope}).`);
  if (summary.skipped) lines.push(`${summary.skipped} preview or development calls left out.`);
  if (summary.total === 0) return lines.join('\n');
  lines.push('', '| Tool | Calls | Failed |', '| --- | --- | --- |');
  for (const [tool, { calls, failed }] of summary.tools) lines.push(`| \`${tool}\` | ${calls} | ${failed} |`);
  lines.push('', '| Day | Calls |', '| --- | --- |');
  for (const [day, calls] of summary.days) lines.push(`| ${day} | ${calls} |`);
  lines.push('', '| Page | Calls |', '| --- | --- |');
  for (const [page, calls] of summary.pages.slice(0, opts.top)) lines.push(`| ${page} | ${calls} |`);
  return lines.join('\n');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.error('Set BLOB_READ_WRITE_TOKEN to the docs-agent-retrieve-log store token. See readme/WEBMCP.md.');
    process.exitCode = 1;
    return;
  }
  const blob = require('@vercel/blob');
  const days = daysBetween(opts.since, opts.until);
  console.error(`Reading webmcp-log/ for ${days.length} days (${opts.since} to ${opts.until})...`);
  const { records, unreadable } = await readRecords(days, blob, 'webmcp-log');
  if (unreadable) console.error(`${unreadable} records couldn't be read and were skipped.`);
  console.log(renderMarkdown(summarize(records, opts), opts));
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { parseArgs, summarize, renderMarkdown };
