#!/usr/bin/env node

// Counts the docs team's outputs for one fiscal year, by quarter, for DevRel's planning spreadsheet,
// and prints an itemized ledger of what it counted. Temporal's fiscal year starts on February 1, so
// FY27 runs from 2026-02-01 to 2027-01-31.
//
//   node bin/report-docs-outputs.js FY27                         # table and itemized ledger
//   node bin/report-docs-outputs.js FY27 --through 2026-12-14    # stop counting after a date
//   node bin/report-docs-outputs.js FY27 --tsv                   # the table, to paste into the sheet
//   node bin/report-docs-outputs.js FY27 --json
//   node bin/report-docs-outputs.js FY27 --branch <ref>          # instead of origin/main
//
// What counts toward each output is described in readme/UTILITIES.md#docs-outputs. The settings
// that git history can't supply, such as the curated agent surfaces, are in bin/docs-outputs.json.
//
// Always exits 0 unless it can't run at all. This is a report, not a check.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const yaml = require('js-yaml');

const CONFIG_FILE = path.join(__dirname, 'docs-outputs.json');
const DEFAULT_BRANCH = 'origin/main';
const PAGE_EXTENSIONS = new Set(['.md', '.mdx']);
const WORKFLOW_FILE = /^\.github\/workflows\/([^/]+\.ya?ml)$/;
const MAX_BUFFER = 1024 * 1024 * 1024;

// In the planning sheet's column order.
const OUTPUTS = [
  { key: 'guides', name: 'Opinionated Guides & Patterns', dirs: ['docs/guides', 'docs/design-patterns'] },
  {
    key: 'bestPractices',
    name: 'Best Practices & Troubleshooting',
    dirs: ['docs/best-practices', 'docs/troubleshooting'],
  },
  { key: 'agentSurfaces', name: 'Agent Surfaces & Tools' },
  { key: 'checks', name: 'Automated Checks & Content Generation' },
];

// The row labels the planning sheet uses.
const QUARTER_LABELS = ['Q1 (Feb–Apr)', 'Q2 (May–Jul)', 'Q3 (Aug–Oct)', 'Q4 (Nov–Jan)'];
const QUARTER_START_MONTHS = [2, 5, 8, 11];

// ---------------------------------------------------------------------------
// Fiscal calendar
// ---------------------------------------------------------------------------

// "FY27", "fy27", "27", or "2027" → 2027, the calendar year the fiscal year ends in.
function parseFiscalYear(value) {
  const match = /^(?:FY)?(\d{2}|\d{4})$/i.exec(String(value).trim());
  if (!match) throw new Error(`Expected a fiscal year such as FY27, not ${value}`);
  const year = Number(match[1]);
  return year < 100 ? 2000 + year : year;
}

function fiscalYearLabel(fiscalYear) {
  return `FY${String(fiscalYear).slice(-2)}`;
}

// The first and last day of a fiscal year, as YYYY-MM-DD.
function fiscalYearRange(fiscalYear) {
  return { start: `${fiscalYear - 1}-02-01`, end: `${fiscalYear}-01-31` };
}

// The fiscal year and quarter (1–4) a YYYY-MM-DD date falls in.
function fiscalQuarter(date) {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  return {
    fiscalYear: month >= 2 ? year + 1 : year,
    quarter: Math.floor(((month + 10) % 12) / 3) + 1,
  };
}

// The first day of a fiscal quarter. Every quarter, Q4 included, starts in the year before the one
// the fiscal year is named for.
function quarterStart(fiscalYear, quarter) {
  return `${fiscalYear - 1}-${String(QUARTER_START_MONTHS[quarter - 1]).padStart(2, '0')}-01`;
}

// ---------------------------------------------------------------------------
// Reading git
// ---------------------------------------------------------------------------

// The pull request number in a squash-merge subject ("Fix a thing (#123)") or a merge commit
// subject ("Merge pull request #123 from ..."), or null.
function prNumber(subject) {
  const match = /\(#(\d+)\)\s*$/.exec(subject) || /^Merge pull request #(\d+)\b/.exec(subject);
  return match ? Number(match[1]) : null;
}

const RECORD_SEPARATOR = '\x1e';
const LOG_FORMAT = `--format=${RECORD_SEPARATOR}%H%x09%cI%x09%an%x09%s`;

// Parses `git log --name-status` output written with LOG_FORMAT. A rename is reported as status R
// with the old path in `from`.
function parseLog(text) {
  return text
    .split(RECORD_SEPARATOR)
    .filter((chunk) => chunk.trim())
    .map((chunk) => {
      const [header, ...lines] = chunk.split('\n');
      const [sha, committed, author, ...subject] = header.split('\t');
      const changes = lines
        .filter((line) => line.trim())
        .map((line) => {
          const [status, first, second] = line.split('\t');
          if (status.startsWith('R')) return { status: 'R', from: first, path: second };
          return { status: status[0], path: first };
        });
      const subjectText = subject.join('\t');
      return { sha, date: committed.slice(0, 10), author, subject: subjectText, pr: prNumber(subjectText), changes };
    });
}

function git(args) {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], { maxBuffer: MAX_BUFFER }).toString('utf8');
}

// A few days before `date`, so git's --since cutoff can't drop a commit the YYYY-MM-DD filter keeps.
function daysBefore(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

// Commits that touch docs/ or .github/workflows, with the files each one added, deleted, or renamed.
function readChangeLog(branch, since) {
  return parseLog(
    git([
      'log',
      branch,
      '--first-parent',
      '--diff-merges=first-parent',
      '-M',
      '--name-status',
      '--diff-filter=ADR',
      `--since=${daysBefore(since, 7)}`,
      LOG_FORMAT,
      '--',
      'docs',
      '.github/workflows',
    ])
  );
}

// Every pull request on the branch, mapped to the commit that merged it.
function readPrIndex(branch) {
  const index = new Map();
  for (const commit of parseLog(git(['log', branch, '--first-parent', LOG_FORMAT]))) {
    // git log is newest first, so later entries are earlier merges.
    if (commit.pr !== null) index.set(commit.pr, commit);
  }
  return index;
}

function readFileAt(sha, file) {
  return git(['show', `${sha}:${file}`]);
}

function branchTip(branch) {
  const [sha, committed] = git(['log', '-1', '--format=%H%x09%cI', branch]).trim().split('\t');
  return { sha, date: committed.slice(0, 10) };
}

function loadConfig(file = CONFIG_FILE) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// ---------------------------------------------------------------------------
// Classifying changes
// ---------------------------------------------------------------------------

function isPage(file) {
  return file.startsWith('docs/') && PAGE_EXTENSIONS.has(path.posix.extname(file));
}

// The name a page is known by: its file name, or its folder's name for an index page. A page
// added under the same name as one deleted in the same commit is a move.
function pageName(file) {
  const { dir, name } = path.posix.parse(file);
  return name === 'index' ? path.posix.basename(dir) : name;
}

// Every page a commit added or moved, with its kind: `index` for a section index page, `partial`,
// `moved`, or `new`. A page that moved carries `from`, its old path: from git's rename detection,
// or from a page with the same name that the same commit deleted. Each deleted page pairs with one
// added page at most.
function classifyPages(changes) {
  const deleted = new Map();
  for (const change of changes) {
    if (change.status === 'D' && isPage(change.path)) {
      const name = pageName(change.path);
      deleted.set(name, [...(deleted.get(name) || []), change.path]);
    }
  }

  const pages = [];
  for (const change of changes) {
    if (!isPage(change.path) || (change.status !== 'A' && change.status !== 'R')) continue;
    let from = change.status === 'R' ? change.from : null;
    if (!from) {
      const sameName = deleted.get(pageName(change.path));
      if (sameName && sameName.length) from = sameName.shift();
    }
    const { name, base } = path.posix.parse(change.path);
    let kind = 'new';
    if (name === 'index') kind = 'index';
    else if (base.startsWith('_')) kind = 'partial';
    else if (from) kind = 'moved';
    pages.push(from ? { path: change.path, kind, from } : { path: change.path, kind });
  }
  return pages;
}

function isUnder(file, dirs) {
  return dirs.some((dir) => file.startsWith(`${dir}/`));
}

// Whether a page counts toward an output whose sections are `dirs`. A page that moved within those
// sections was counted when it was first added. A page moved in from another section is new to the
// output, so it counts.
function countsAsNew(page, dirs) {
  if (page.kind === 'new') return true;
  return page.kind === 'moved' && !isUnder(page.from, dirs);
}

// The weight of a page added by pull request `pr`: 1 unless bin/docs-outputs.json says otherwise.
function pageWeight(pr, config) {
  const entry = (config.pageWeights || []).find((weight) => weight.prs.includes(pr));
  return entry ? entry.weight : 1;
}

// The events a workflow runs on, or null if the file isn't a YAML mapping.
function workflowTriggers(source) {
  let doc;
  try {
    doc = yaml.load(source);
  } catch {
    return null;
  }
  if (!doc || typeof doc !== 'object') return null;
  // YAML 1.1 parsers read a bare `on` key as the boolean true.
  const on = doc.on ?? doc.true;
  if (typeof on === 'string') return [on];
  if (Array.isArray(on)) return on.map(String);
  if (on && typeof on === 'object') return Object.keys(on);
  return [];
}

// A reusable workflow that runs only when another workflow calls it, such as check-code-samples.yml.
// The workflows that call it are what get counted.
function isReusableOnly(source) {
  const triggers = workflowTriggers(source);
  return Boolean(triggers && triggers.length && triggers.every((trigger) => trigger === 'workflow_call'));
}

// Every workflow file a commit added, with how it counts: `new`, `excluded` (with the config note),
// or `reusable`. `readFile(path)` returns the file as the commit added it.
function classifyWorkflows(changes, config, readFile) {
  const excluded = new Map((config.excludedWorkflows || []).map((entry) => [entry.file, entry.note || '']));
  const workflows = [];
  for (const change of changes) {
    if (change.status !== 'A') continue;
    const match = WORKFLOW_FILE.exec(change.path);
    if (!match) continue;
    const file = match[1];
    if (excluded.has(file)) workflows.push({ path: change.path, file, kind: 'excluded', note: excluded.get(file) });
    else if (isReusableOnly(readFile(change.path))) workflows.push({ path: change.path, file, kind: 'reusable' });
    else workflows.push({ path: change.path, file, kind: 'new' });
  }
  return workflows;
}

// When each curated agent surface landed: the first of its pull requests to merge. `missing` lists
// pull requests that aren't on the branch yet.
function resolveAgentSurfaces(items, prIndex) {
  return items.map((item) => {
    const landed = item.prs
      .map((pr) => prIndex.get(pr))
      .filter(Boolean)
      .sort((a, b) => a.date.localeCompare(b.date));
    const missing = item.prs.filter((pr) => !prIndex.has(pr));
    return {
      name: item.name,
      prs: item.prs,
      missing,
      date: landed.length ? landed[0].date : null,
      authors: [...new Set(landed.map((commit) => commit.author))],
      shas: landed.map((commit) => commit.sha),
    };
  });
}

// ---------------------------------------------------------------------------
// Counting
// ---------------------------------------------------------------------------

// Rounds away floating-point noise first, so 54 × 0.2 = 10.800000000000002 reads as 10.8.
function tidy(value) {
  return Number(value.toFixed(6));
}

function roundCount(value) {
  return Math.round(tidy(value));
}

// Counts the four outputs for one fiscal year, up to and including `through` (YYYY-MM-DD).
// `commits` come from readChangeLog, `prIndex` from readPrIndex, and `readFile(sha, path)` returns a
// file at a commit.
function countOutputs({ commits, prIndex, config, fiscalYear, through, readFile }) {
  const { start, end } = fiscalYearRange(fiscalYear);
  const last = through && through < end ? through : end;
  const inRange = (date) => date >= start && date <= last;
  const quarterOf = (date) => fiscalQuarter(date).quarter;

  const outputs = Object.fromEntries(OUTPUTS.map((output) => [output.key, { ...output, items: [], skipped: [] }]));

  // Oldest first, so the ledger reads in order. git log lists newest first, and reversing before the
  // stable sort keeps commits from the same day in merge order.
  const ordered = commits
    .filter((commit) => inRange(commit.date))
    .reverse()
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const commit of ordered) {
    const base = {
      quarter: quarterOf(commit.date),
      date: commit.date,
      prs: commit.pr ? [commit.pr] : [],
      shas: [commit.sha],
      authors: [commit.author],
    };

    const pages = classifyPages(commit.changes);
    for (const key of ['guides', 'bestPractices']) {
      const output = outputs[key];
      for (const page of pages.filter((p) => isUnder(p.path, output.dirs))) {
        if (countsAsNew(page, output.dirs)) {
          const item = page.kind === 'moved' ? `${page.path} (moved in from ${page.from})` : page.path;
          output.items.push({ ...base, item, weight: pageWeight(commit.pr, config) });
        } else {
          output.skipped.push({ ...base, item: page.path, reason: skipReason(page) });
        }
      }
    }

    const workflows = classifyWorkflows(commit.changes, config, (file) => readFile(commit.sha, file));
    for (const workflow of workflows) {
      if (workflow.kind === 'new') outputs.checks.items.push({ ...base, item: workflow.file, weight: 1 });
      else outputs.checks.skipped.push({ ...base, item: workflow.file, reason: skipReason(workflow) });
    }
  }

  for (const surface of resolveAgentSurfaces(config.agentSurfaces || [], prIndex)) {
    const entry = { prs: surface.prs, shas: surface.shas, authors: surface.authors, item: surface.name };
    if (surface.date === null) {
      outputs.agentSurfaces.skipped.push({ ...entry, date: null, quarter: null, reason: 'not merged yet' });
    } else if (inRange(surface.date)) {
      const note = surface.missing.length
        ? ` (${surface.missing.map((pr) => `#${pr}`).join(', ')} not merged yet)`
        : '';
      outputs.agentSurfaces.items.push({
        ...entry,
        date: surface.date,
        quarter: quarterOf(surface.date),
        item: surface.name + note,
        weight: 1,
      });
    }
  }
  outputs.agentSurfaces.items.sort((a, b) => a.date.localeCompare(b.date));

  // Quarters that haven't started by `last` have no count, rather than a count of 0.
  const started = [1, 2, 3, 4].map((quarter) => quarterStart(fiscalYear, quarter) <= last);
  const result = OUTPUTS.map(({ key, dirs }) => {
    const output = outputs[key];
    const raw = [0, 0, 0, 0];
    for (const item of output.items) raw[item.quarter - 1] += item.weight;
    const rawTotal = tidy(raw.reduce((sum, value) => sum + value, 0));
    return {
      key,
      name: output.name,
      countsPages: Boolean(dirs),
      quarters: raw.map((value, i) => (started[i] ? tidy(value) : null)),
      counts: raw.map((value, i) => (started[i] ? roundCount(value) : null)),
      total: roundCount(rawTotal),
      rawTotal,
      items: output.items,
      skipped: output.skipped,
    };
  });

  return { fiscalYear: fiscalYearLabel(fiscalYear), start, end, through: last, outputs: result };
}

function skipReason(entry) {
  switch (entry.kind) {
    case 'moved':
      return `moved from ${entry.from}`;
    case 'index':
      return 'section index page';
    case 'partial':
      return 'partial';
    case 'reusable':
      return 'reusable workflow (workflow_call only)';
    case 'excluded':
      return `excluded in bin/docs-outputs.json${entry.note ? `. ${entry.note}` : ''}`;
    default:
      return entry.kind;
  }
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

function formatNumber(value) {
  return value === null ? '–' : String(value);
}

function textTable(header, rows) {
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((row) => String(row[i]).length)));
  const format = (row) =>
    row
      .map((cell, i) => (i === 0 ? String(cell).padEnd(widths[i]) : String(cell).padStart(widths[i])))
      .join('  ')
      .trimEnd();
  return [format(header), widths.map((w) => '-'.repeat(w)).join('  '), ...rows.map(format)].join('\n');
}

function prLabel(entry) {
  if (entry.prs.length) return entry.prs.map((pr) => `#${pr}`).join(' ');
  return entry.shas.length ? entry.shas[0].slice(0, 7) : '';
}

// Ledger rows. Pages are grouped by commit, so a pull request that added 45 pages is one row with
// the pages listed under it.
function ledgerGroups(items, groupByCommit) {
  const groups = [];
  for (const item of items) {
    if (!groupByCommit) {
      groups.push({ entries: [item] });
      continue;
    }
    const key = `${item.shas.join(',')}|${item.weight}`;
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.entries.push(item);
    else groups.push({ key, entries: [item] });
  }
  return groups;
}

function describeGroup(entries) {
  const weight = entries[0].weight;
  if (entries.length === 1) return weight === 1 ? entries[0].item : `${entries[0].item} (× ${weight})`;
  if (weight === 1) return `${entries.length} pages`;
  return `${entries.length} pages × ${weight} = ${tidy(entries.length * weight)}`;
}

function formatLedger(output) {
  const title = output.rawTotal === output.total ? `${output.total}` : `${output.total} (${output.rawTotal} raw)`;
  const lines = [`${output.name}: ${title}`];
  if (!output.items.length) lines.push('  Nothing counted.');

  const groups = ledgerGroups(output.items, output.countsPages).map(({ entries }) => ({
    columns: [`Q${entries[0].quarter}`, entries[0].date, prLabel(entries[0]), entries[0].authors.join(', ')],
    description: describeGroup(entries),
    pages: entries.length > 1 ? entries.map((entry) => entry.item) : [],
  }));
  const widths = [0, 1, 2, 3].map((i) => Math.max(0, ...groups.map((group) => group.columns[i].length)));
  for (const group of groups) {
    lines.push(`  ${group.columns.map((cell, i) => cell.padEnd(widths[i])).join('  ')}  ${group.description}`);
    for (const page of group.pages) lines.push(`      ${page}`);
  }

  if (output.skipped.length) {
    lines.push('  Not counted:');
    for (const entry of output.skipped) {
      const when = entry.date ? `${entry.date}  ` : '';
      lines.push(`    ${when}${prLabel(entry)}  ${entry.item}: ${entry.reason}`);
    }
  }
  return lines.join('\n');
}

function formatText(report, source) {
  const header = ['Output', 'Q1', 'Q2', 'Q3', 'Q4', 'Total'];
  const rows = report.outputs.map((output) => [output.name, ...output.counts.map(formatNumber), output.total]);
  const fractional = report.outputs.filter((output) =>
    output.quarters.some((value) => value !== null && value !== Math.round(value))
  );

  const span = report.through < report.start ? 'which has not started yet' : `through ${report.through}`;
  const lines = [
    `Docs outputs for ${report.fiscalYear} (${report.start} to ${report.end}), ${span}`,
    `From the first-parent history of ${source.branch} at ${source.sha.slice(0, 7)} (${source.date}).`,
    '',
    textTable(header, rows),
  ];
  if (fractional.length) {
    lines.push('', 'Weighted pages make these raw values fractional. Each cell is rounded, and each total is the');
    lines.push('rounded raw sum:');
    for (const output of fractional) {
      lines.push(`  ${output.name}: ${output.quarters.map(formatNumber).join(' / ')} = ${output.rawTotal}`);
    }
  }
  for (const output of report.outputs) lines.push('', formatLedger(output));
  return lines.join('\n');
}

// Q1–Q4 and Total rows, one column per output in the sheet's order, with no labels, so the block
// pastes straight over the sheet's numbers. A quarter that hasn't started is left blank.
function formatTsv(report) {
  const rows = [0, 1, 2, 3].map((i) =>
    report.outputs.map((output) => (output.counts[i] === null ? '' : output.counts[i])).join('\t')
  );
  rows.push(report.outputs.map((output) => output.total).join('\t'));
  return rows.join('\n');
}

function tsvHint(report) {
  return [
    `${report.fiscalYear} through ${report.through}. Rows: ${QUARTER_LABELS.join(', ')}, Total.`,
    `Columns: ${report.outputs.map((output) => output.name).join(', ')}.`,
    `Paste at the Q1 cell under ${report.outputs[0].name}.`,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // Date rolls 2026-02-30 over to March 2, so compare the round trip.
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function parseArgs(argv) {
  const options = { format: 'text', branch: DEFAULT_BRANCH };
  const valued = { '--through': 'through', '--branch': 'branch' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--tsv') options.format = 'tsv';
    else if (arg === '--json') options.format = 'json';
    else if (valued[arg]) {
      if (i + 1 >= argv.length) throw new Error(`${arg} needs a value`);
      options[valued[arg]] = argv[++i];
    } else if (arg.startsWith('--')) throw new Error(`Unknown argument: ${arg}`);
    else if (options.fiscalYear === undefined) options.fiscalYear = parseFiscalYear(arg);
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  if (options.fiscalYear === undefined) {
    throw new Error('Usage: report-docs-outputs.js FY27 [--through YYYY-MM-DD] [--tsv | --json] [--branch <ref>]');
  }
  if (options.through !== undefined && !isDate(options.through)) {
    throw new Error(`--through must be a date such as 2026-12-14, not ${options.through}`);
  }
  return options;
}

function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  const { start, end } = fiscalYearRange(options.fiscalYear);
  const through = options.through || (today() < end ? today() : end);

  const report = countOutputs({
    commits: readChangeLog(options.branch, start),
    prIndex: readPrIndex(options.branch),
    config: loadConfig(),
    fiscalYear: options.fiscalYear,
    through,
    readFile: readFileAt,
  });

  if (options.format === 'tsv') return { output: formatTsv(report), note: tsvHint(report) };
  const source = { branch: options.branch, ...branchTip(options.branch) };
  if (options.format === 'json') return { output: JSON.stringify({ ...report, source }, null, 2) };
  return { output: formatText(report, source) };
}

module.exports = {
  OUTPUTS,
  parseFiscalYear,
  fiscalYearLabel,
  fiscalYearRange,
  fiscalQuarter,
  quarterStart,
  prNumber,
  parseLog,
  pageName,
  classifyPages,
  pageWeight,
  workflowTriggers,
  isReusableOnly,
  classifyWorkflows,
  resolveAgentSurfaces,
  countOutputs,
  formatTsv,
  parseArgs,
};

if (require.main === module) {
  try {
    const { output, note } = main();
    console.log(output);
    // To stderr, so `--tsv | pbcopy` copies only the numbers.
    if (note) console.error(`\n${note}`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
