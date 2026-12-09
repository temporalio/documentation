#!/usr/bin/env node

// Finds SDK code written into docs/ by hand, in the pages a pull request
// changes, instead of pulled from temporalio/documentation-sdk-code-examples
// with Snipsync. Then looks for that code in a checkout of the examples
// repository.
//
//   node bin/check-unsynced-code.js --base <ref> --head <ref> --examples <dir> --json <file> [--write --pr <number>]
//   node bin/check-unsynced-code.js --render <file> [--examples-pr <url>] [--examples-pr-status kept]
//   node bin/check-unsynced-code.js --render <file> --examples-pr-body
//
// The first form finds the docs pages that changed between the two refs and
// writes a JSON report. Every code block in those pages at the head counts when
// it's tagged with an SDK language and sits outside SNIPSTART and SNIPEND
// markers, whether or not the pull request added it. A block is new when its
// code isn't in any hand-written block of the changed files at the base. Each
// block gets one of three results:
//
//   snippet   The examples repository has the code inside a snippet. The page
//             should use that snippet's markers instead.
//   unmarked  The examples repository has the code, but not inside a snippet.
//             Someone needs to add markers around it there.
//   missing   The examples repository doesn't have the code. With --write, a
//             new block is written into the examples checkout, wrapped in
//             markers, so the workflow can open a draft pull request with it.
//             A block that was already on the page is only listed in the
//             comment, so a small edit doesn't open a large pull request.
//
// The second form prints the docs pull request comment for a report, and the
// third prints the description for the examples pull request.
//
// Always exits 0 unless it can't run at all. This is a report, not a check.
// See .github/workflows/check-unsynced-code.yml.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { extractCodeBlocks } = require('./code-blocks');

const DOCS_DIR = 'docs';
const DOC_EXTENSIONS = new Set(['.md', '.mdx']);
const MAX_BUFFER = 256 * 1024 * 1024;
const EXAMPLES_REPO = 'temporalio/documentation-sdk-code-examples';

// A partial match needs this many non-blank lines, so a one-line call such as
// `await handle.signal(...)` isn't matched to whichever file happens to use it.
const MIN_PARTIAL_LINES = 3;

// Each SDK language tag mapped to its sandbox folder in the examples
// repository, the comment that starts a Snipsync marker in that language, and
// how generated files are named. The keys match SDK_LANGUAGES in
// bin/report-snipsync-coverage.js.
const SANDBOXES = {
  python: { dir: 'python-sandbox', comment: '#', exts: ['.py'], file: (n) => `snippet_${n}.py` },
  typescript: { dir: 'typescript-sandbox', comment: '//', exts: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'] },
  go: { dir: 'go-sandbox', comment: '//', exts: ['.go'], file: (n) => `snippet_${n}.go` },
  java: { dir: 'java-sandbox', comment: '//', exts: ['.java'], file: (n) => `Snippet${n}.java` },
  dotnet: { dir: 'dotnet-sandbox', comment: '//', exts: ['.cs'], file: (n) => `Snippet${n}.cs` },
  ruby: { dir: 'ruby-sandbox', comment: '#', exts: ['.rb'], file: (n) => `snippet_${n}.rb` },
  php: { dir: 'php-sandbox', comment: '//', exts: ['.php'], file: (n) => `snippet_${n}.php` },
  rust: { dir: 'rust-sandbox', comment: '//', exts: ['.rs'], file: (n) => `snippet_${n}.rs` },
};

const LANGUAGE_TAGS = {
  py: 'python',
  python: 'python',
  ts: 'typescript',
  typescript: 'typescript',
  tsx: 'typescript',
  js: 'typescript',
  javascript: 'typescript',
  jsx: 'typescript',
  go: 'go',
  golang: 'go',
  java: 'java',
  cs: 'dotnet',
  csharp: 'dotnet',
  'c#': 'dotnet',
  dotnet: 'dotnet',
  rb: 'ruby',
  ruby: 'ruby',
  php: 'php',
  rs: 'rust',
  rust: 'rust',
};

// TypeScript-sandbox files keep the extension the page's fence used.
const TYPESCRIPT_EXTENSIONS = { tsx: '.tsx', js: '.js', javascript: '.js', jsx: '.jsx' };

// ---------------------------------------------------------------------------
// Code comparison
// ---------------------------------------------------------------------------

// Code reduced to its non-blank lines with surrounding whitespace removed, so
// a block matches its source whatever the indentation on either side.
function normalize(code) {
  return code
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function key(lines) {
  return lines.join('\n');
}

// Whether `needle` appears as consecutive lines of `haystack`.
function containsLines(haystack, needle) {
  if (needle.length === 0 || needle.length > haystack.length) return false;
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// The examples repository
// ---------------------------------------------------------------------------

const SNIPPET_START = /@@@SNIPSTART\s+([^\s?>*]+)/;
const SNIPPET_END = /@@@SNIPEND/;

// The snippets in one source file, and its code outside them. Marker lines are
// left out, as Snipsync leaves them out of what it copies.
function parseSourceFile(source) {
  const snippets = [];
  const open = [];
  const lines = [];
  for (const line of source.split('\n')) {
    const start = line.match(SNIPPET_START);
    if (start) {
      open.push({ id: start[1], lines: [] });
      continue;
    }
    if (SNIPPET_END.test(line)) {
      const snippet = open.pop();
      if (snippet) snippets.push({ id: snippet.id, lines: normalize(snippet.lines.join('\n')) });
      continue;
    }
    for (const snippet of open) snippet.lines.push(line);
    lines.push(line);
  }
  return { snippets, lines: normalize(lines.join('\n')) };
}

// Every tracked source file in the examples checkout, with its snippets.
function readExamples(dir) {
  const files = execFileSync('git', ['-C', dir, 'ls-files', '-z'], { maxBuffer: MAX_BUFFER })
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  const extensions = new Set(Object.values(SANDBOXES).flatMap((sandbox) => sandbox.exts));
  const sources = [];
  const ids = new Set();
  for (const file of files) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    for (const match of text.matchAll(new RegExp(SNIPPET_START, 'g'))) ids.add(match[1]);
    if (!extensions.has(path.extname(file))) continue;
    sources.push({ path: file, ...parseSourceFile(text) });
  }
  return { sources, ids };
}

// Where the examples repository has a block's code, best match first.
function findInExamples(lines, language, examples) {
  const sandbox = SANDBOXES[language];
  const candidates = examples.sources.filter(
    (source) => source.path.startsWith(`${sandbox.dir}/`) && sandbox.exts.includes(path.extname(source.path))
  );
  const partial = lines.length >= MIN_PARTIAL_LINES;
  const target = key(lines);

  for (const source of candidates) {
    const snippet = source.snippets.find((s) => key(s.lines) === target);
    if (snippet) return { status: 'snippet', id: snippet.id, exact: true, file: source.path };
  }
  if (!partial) return { status: 'missing' };
  for (const source of candidates) {
    const snippet = source.snippets.find((s) => containsLines(s.lines, lines));
    if (snippet) return { status: 'snippet', id: snippet.id, exact: false, file: source.path };
  }
  for (const source of candidates) {
    if (containsLines(source.lines, lines)) return { status: 'unmarked', file: source.path };
  }
  return { status: 'missing' };
}

// ---------------------------------------------------------------------------
// The pull request's docs changes
// ---------------------------------------------------------------------------

function git(args) {
  return execFileSync('git', args, { maxBuffer: MAX_BUFFER }).toString('utf8');
}

function isDocFile(file) {
  return file.startsWith(`${DOCS_DIR}/`) && DOC_EXTENSIONS.has(path.extname(file));
}

// Changed docs files at `head`, and the paths they had at `base`.
function changedDocs(base, head) {
  const entries = git(['diff', '--name-status', '-z', '-M', base, head, '--', DOCS_DIR]).split('\0');
  const changed = [];
  for (let i = 0; i < entries.length && entries[i]; ) {
    const status = entries[i++];
    if (status.startsWith('R') || status.startsWith('C')) {
      const from = entries[i++];
      const to = entries[i++];
      changed.push({ path: to, basePath: from });
    } else {
      const file = entries[i++];
      if (status !== 'D') changed.push({ path: file, basePath: status === 'A' ? null : file });
    }
  }
  return changed.filter((entry) => isDocFile(entry.path));
}

function show(ref, file) {
  try {
    return git(['show', `${ref}:${file}`]);
  } catch {
    return null;
  }
}

function sdkBlocks(source) {
  return extractCodeBlocks(source)
    .map((block) => ({ ...block, language: LANGUAGE_TAGS[block.lang] || null }))
    .filter((block) => block.language);
}

// Every SDK block in `files` at head that sits outside Snipsync markers.
// `files` is [{ path, base, head }] with each page's source at both refs (base
// is null for a new page). A block is `added` when its code wasn't written by
// hand in any of those files at base, so moving a block from one changed page
// to another, or reindenting it, doesn't count as adding it.
function unsyncedBlocks(files) {
  const before = new Set();
  for (const file of files) {
    if (file.base === null) continue;
    for (const block of sdkBlocks(file.base)) {
      if (!block.snipsync) before.add(`${block.language}\n${key(normalize(block.code))}`);
    }
  }

  const blocks = [];
  for (const file of files) {
    for (const block of sdkBlocks(file.head)) {
      if (block.snipsync) continue;
      const lines = normalize(block.code);
      if (lines.length === 0) continue;
      blocks.push({
        file: file.path,
        line: block.line,
        lang: block.lang,
        language: block.language,
        component: block.component,
        added: !before.has(`${block.language}\n${key(lines)}`),
        code: block.code,
        lines,
      });
    }
  }
  return blocks;
}

// ---------------------------------------------------------------------------
// Files for blocks the examples repository doesn't have
// ---------------------------------------------------------------------------

// The folder for a page's code inside a sandbox: the page's path under its SDK
// folder for docs/develop/<sdk>/ pages, and its path under docs/ otherwise.
function pageFolder(file) {
  const parts = file.replace(/\.mdx?$/, '').split('/');
  parts.shift(); // docs
  if (parts[0] === 'develop' && parts.length > 2) parts.splice(0, 2);
  if (parts.length > 1 && parts[parts.length - 1] === 'index') parts.pop();
  return parts.join('/');
}

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function fileName(language, lang, n) {
  if (language === 'typescript') return `snippet-${n}${TYPESCRIPT_EXTENSIONS[lang] || '.ts'}`;
  return SANDBOXES[language].file(n);
}

// A unique snippet ID and a path in the examples repository for each missing
// block. IDs follow the examples repository's <language>-<topic>-<detail>
// convention and skip any ID already used there.
function planFiles(blocks, takenIds) {
  const taken = new Set(takenIds);
  const counters = new Map();
  return blocks.map((block) => {
    const sandbox = SANDBOXES[block.language];
    const folder = pageFolder(block.file);
    const counter = `${block.language}\n${folder}`;
    let n = counters.get(counter) || 0;
    let id;
    do {
      n += 1;
      id = `${block.language}-${slug(folder)}-${n}`;
    } while (taken.has(id));
    counters.set(counter, n);
    taken.add(id);
    return { ...block, id, path: path.posix.join(sandbox.dir, folder, fileName(block.language, block.lang, n)) };
  });
}

// The file written for a missing block: a note on where it came from, then the
// block's code between Snipsync markers.
function fileContents(block, pr) {
  const { comment } = SANDBOXES[block.language];
  const source = `${block.file}:${block.line}`;
  const from = pr ? `documentation PR #${pr} (${source})` : source;
  const note = [
    `${comment} Copied from ${from} by the Check Unsynced Code workflow.`,
    `${comment} Make it build and run, add a test, and move it if it belongs elsewhere in this sandbox.`,
  ];
  const code = block.code.replace(/\n+$/, '');
  const start = `${comment} @@@SNIPSTART ${block.id}`;
  const end = `${comment} @@@SNIPEND`;

  if (block.language === 'php') {
    // A PHP file is HTML until `<?php`, so the markers must be inside a PHP tag.
    if (/^\s*<\?php/.test(code)) {
      return `<?php // @@@SNIPSTART ${block.id} ?>\n${code}\n${end}\n`;
    }
    return `<?php\n\n${note.join('\n')}\n\n${start}\n${code}\n${end}\n`;
  }
  return `${note.join('\n')}\n\n${start}\n${code}\n${end}\n`;
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

function blockLink(block, repo, sha) {
  const label = `${block.file}:${block.line}`;
  return repo && sha ? `[${label}](https://github.com/${repo}/blob/${sha}/${block.file}#L${block.line})` : `\`${label}\``;
}

// The pull request comment for a report.
function renderMarkdown(report, { examplesPr, examplesPrStatus } = {}) {
  const { blocks, repo, sha } = report;
  const out = ['### Hand-written SDK code', ''];
  if (blocks.length === 0) {
    out.push("The pages this pull request changes don't have SDK code outside Snipsync markers.");
    if (examplesPr) out.push('', `The draft pull request in \`${EXAMPLES_REPO}\` was closed: ${examplesPr}`);
    return out.join('\n') + '\n';
  }

  const word = blocks.length === 1 ? 'block' : 'blocks';
  out.push(
    `The pages this pull request changes have ${blocks.length} SDK code ${word} outside Snipsync markers. ` +
      `Code in a page isn't compiled or tested. Please move this snippet to a fully working example in [\`${EXAMPLES_REPO}\`](https://github.com/${EXAMPLES_REPO}) ` +
      'where it will be compiled on every pull request there and synced into the page with Snipsync.',
    ''
  );

  const snippet = blocks.filter((block) => block.match.status === 'snippet');
  const unmarked = blocks.filter((block) => block.match.status === 'unmarked');
  const missing = blocks.filter((block) => block.match.status === 'missing' && block.target);
  const existing = blocks.filter((block) => block.match.status === 'missing' && !block.target);

  if (snippet.length) {
    out.push(
      '#### Already in a snippet',
      '',
      'Replace each block with the markers for its snippet.' +
        'When the block is only part of the snippet, use `selectedLines` to show that part.',
      ''
    );
    for (const block of snippet) {
      const part = block.match.exact ? '' : ' (part of it)';
      out.push(`- ${blockLink(block, repo, sha)}: \`${block.match.id}\`${part} in \`${block.match.file}\``);
    }
    out.push('');
  }

  if (unmarked.length) {
    out.push(
      '#### In the examples repository without markers',
      '',
      `Add \`@@@SNIPSTART\` and \`@@@SNIPEND\` comments around this code in \`${EXAMPLES_REPO}\`, then replace the block with markers for that snippet.`,
      ''
    );
    for (const block of unmarked) out.push(`- ${blockLink(block, repo, sha)}: \`${block.match.file}\``);
    out.push('');
  }

  if (missing.length) {
    out.push('#### Not in the examples repository', '');
    if (examplesPr && examplesPrStatus === 'kept') {
      out.push(
        `Someone has pushed to the draft pull request ${examplesPr}, so this workflow didn't overwrite it. ` +
          'Add the code below to it by hand.',
        ''
      );
    } else if (examplesPr) {
      out.push(
        `The draft pull request ${examplesPr} adds this code to the examples repository. ` +
          'Make it build there, merge it, and then replace each block with its markers and run `yarn snipsync`.',
        ''
      );
    } else {
      out.push(
        `Add this code to \`${EXAMPLES_REPO}\` between Snipsync markers, then replace each block with its markers. ` +
          "This workflow couldn't open a pull request for it, which happens on pull requests from forks.",
        ''
      );
    }
    for (const block of missing) {
      out.push(`- ${blockLink(block, repo, sha)} → \`${block.target.path}\`, snippet \`${block.target.id}\``);
    }
    out.push('');
  }

  if (existing.length) {
    out.push(
      '#### Already on the page and not in the examples repository',
      '',
      'This pull request didn\'t add this code, so this workflow doesn\'t copy it to the examples repository. ' +
        `To sync it, add it to \`${EXAMPLES_REPO}\` between Snipsync markers, then replace each block with its markers.`,
      ''
    );
    for (const block of existing) out.push(`- ${blockLink(block, repo, sha)}`);
    out.push('');
  }

  return out.join('\n');
}

// The examples pull request description for a report.
function renderExamplesPr(report) {
  const missing = report.blocks.filter((block) => block.match.status === 'missing' && block.target);
  const docsPr = report.pr ? `https://github.com/${report.repo}/pull/${report.pr}` : null;
  const out = [
    docsPr
      ? `Companion to ${docsPr}, which writes this code into docs pages by hand.`
      : 'Code that a documentation pull request writes into docs pages by hand.',
    '',
    'The Check Unsynced Code workflow in `temporalio/documentation` opened this draft. It copied each block as written, ' +
      "so most of them won't compile yet. Before marking it ready:",
    '',
    '- [ ] Turn each file into code that builds, following the layout of its sandbox, and add tests where practical.',
    '- [ ] Run the sandbox\'s local commands from CONTRIBUTING.md and list them here.',
    '- [ ] After this merges, replace each block in the docs pull request with its markers and run `yarn snipsync`.',
    '',
    'Pushing to this branch stops the workflow from overwriting it, so add later changes from the docs pull request by hand.',
    '',
    '| Snippet | File | Docs block | Page markers |',
    '| --- | --- | --- | --- |',
  ];
  for (const block of missing) {
    const docs = report.sha
      ? `[${block.file}:${block.line}](https://github.com/${report.repo}/blob/${report.sha}/${block.file}#L${block.line})`
      : `${block.file}:${block.line}`;
    out.push(
      `| \`${block.target.id}\` | \`${block.target.path}\` | ${docs} | \`<!--SNIPSTART ${block.target.id}-->\` \`<!--SNIPEND-->\` |`
    );
  }
  return out.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const flags = new Set(['--write', '--examples-pr-body']);
  const args = { write: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (flags.has(arg)) args[arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = true;
    else if (arg.startsWith('--')) args[arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = argv[++i];
  }
  return args;
}

function scan({ base, head, examples, pr, repo, write }) {
  const files = changedDocs(base, head)
    .map((entry) => ({
      path: entry.path,
      base: entry.basePath ? show(base, entry.basePath) : null,
      head: show(head, entry.path),
    }))
    .filter((file) => file.head !== null);

  const blocks = unsyncedBlocks(files);
  const examplesIndex = readExamples(examples);
  for (const block of blocks) block.match = findInExamples(block.lines, block.language, examplesIndex);

  const missing = blocks.filter((block) => block.match.status === 'missing' && block.added);
  const planned = planFiles(missing, examplesIndex.ids);
  missing.forEach((block, i) => {
    block.target = { id: planned[i].id, path: planned[i].path };
  });

  if (write) {
    for (const block of missing) {
      const target = path.join(examples, block.target.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, fileContents({ ...block, ...block.target }, pr));
    }
  }

  return {
    repo: repo || null,
    pr: pr || null,
    sha: git(['rev-parse', head]).trim(),
    files: files.length,
    blocks: blocks.map(({ lines, code, ...rest }) => rest),
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.render) {
    const report = JSON.parse(fs.readFileSync(args.render, 'utf8'));
    if (args.examplesPrBody) {
      process.stdout.write(renderExamplesPr(report));
    } else {
      process.stdout.write(renderMarkdown(report, args));
    }
    return;
  }

  for (const required of ['base', 'head', 'examples', 'json']) {
    if (!args[required]) {
      console.error(`Missing --${required}. See the comment at the top of ${path.basename(__filename)}.`);
      process.exit(2);
    }
  }
  const report = scan(args);
  fs.writeFileSync(args.json, JSON.stringify(report, null, 2) + '\n');

  const counts = { snippet: 0, unmarked: 0, missing: 0 };
  const added = report.blocks.filter((block) => block.added).length;
  for (const block of report.blocks) counts[block.match.status] += 1;
  console.log(
    `${report.files} changed docs files, ${report.blocks.length} SDK code blocks outside Snipsync markers ` +
      `(${added} added by this pull request): ` +
      `${counts.snippet} already in a snippet, ${counts.unmarked} in the examples repository without markers, ` +
      `${counts.missing} not in the examples repository.`
  );
  for (const block of report.blocks) {
    const where = block.target ? ` -> ${block.target.path} (${block.target.id})` : block.match.id ? ` -> ${block.match.id}` : '';
    const state = block.added ? 'added' : 'existing';
    console.log(`  ${block.file}:${block.line} [${block.lang}] ${state} ${block.match.status}${where}`);
  }
}

if (require.main === module) main();

module.exports = {
  normalize,
  containsLines,
  parseSourceFile,
  findInExamples,
  unsyncedBlocks,
  pageFolder,
  planFiles,
  fileContents,
  renderMarkdown,
  renderExamplesPr,
};
