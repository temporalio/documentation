# Temporal Documentation Site Utilities

This file documents utilities meant to support repository health. These utilities are not meant for use by contributors.

## check-orphan-pages

[**Docusaurus**](https://docusaurus.io) serves all files, whether they are mentioned in sidebars.js or not.
[**Algolia**](https://algolia.com) will index these files so they show up in search, even though we intend to hide them.

`bin/check-orphan-pages.js` (run via `yarn check:orphans`) audits unreferenced docs files so they can be evaluated and,
if needed, hidden in Docusaurus. It scans every `.md`/`.mdx` file under `docs/` and reports the ones that are **not
reachable from any sidebar entry** in `sidebars.js` (this repo's `documentation` sidebar and its `tctl` sidebar are both
checked).

It helps you find:

- Stray or deprecated documentation pages that aren't in the site navigation
- Files that are publicly accessible but unintentionally published
- Gaps in `id:` usage where default IDs don't match sidebar references

A page is automatically exempt, no action needed, when it is:

- Excluded from the docs build entirely (a leading-underscore partial, matching `docusaurus.config.js`'s `docs.exclude`
  globs) — these are never rendered as standalone pages, so they can't be orphaned
- Frontmatter `draft: true` — Docusaurus renders drafts in preview mode but never in production, so there's nothing to
  warn about
- Frontmatter `unlisted: true` — Docusaurus's own mechanism for a page that renders and gets a real URL, but is
  deliberately left out of navigation. Prefer this over `draft: true` for a page that must stay linkable (some
  "deprecated" pages are intentionally left visible outside navigation and linked from other pages — setting those to
  `draft` would 404 those inbound links and break `yarn build`/CI/Vercel).

Anything else not in the sidebar is either a real gap (add it to `sidebars.js`) or a deliberate, tracked exception
recorded in `bin/orphan-pages-baseline.json` with a note explaining why.

**Please note**:

- The `sidebars.js` file does not use `/path/to/file.mdx`. It uses `/path/to/folder/your-file-id`, which uses the
  `id: your-file-id` declared in the file's YAML frontmatter if present, or else the filename.
- Slugs are not equivalent to ids. Slugs determine the URL; ids are what `sidebars.js` uses to stitch pages into
  navigation. A file can have a `slug` and still be an orphan if no sidebar entry references its `id`.

### What it does

1. **Requires `sidebars.js` directly** (rather than regex-scraping it) and walks every sidebar array, collecting every
   doc id referenced by a plain string, a `{type: 'doc', id}` item, or a category's own `link.id` plus its nested
   `items` (recursively).
2. **Walks every `.md`/`.mdx` file under `docs/`**, skipping anything the docs build itself would exclude.
3. For each remaining file, computes its doc id from directory + frontmatter `id` override (or filename), and checks
   it against the collected set of sidebar ids.
4. Anything not covered, not `draft`, and not `unlisted` is compared against `bin/orphan-pages-baseline.json`. New
   orphans not in the baseline fail the check (exit code 2); baseline entries that are no longer orphaned are reported
   as stale so the baseline doesn't accumulate exceptions nobody needs anymore.

### Usage

```bash
yarn check:orphans                                    # report
node ./bin/check-orphan-pages.js --json                # machine-readable
node ./bin/check-orphan-pages.js --update-baseline      # accept all current gaps into the baseline
```

### Work

After running the check, review each newly flagged file carefully.

- Some files may be intentionally excluded from the sidebar, such as deprecated pages or internal partials — mark
  those `unlisted: true` in frontmatter, which needs no baseline entry.
- Others may be unintentional omissions that should be added to `sidebars.js`.
- Others are known, accepted exceptions for now — add them to `bin/orphan-pages-baseline.json` with a note explaining
  why (an empty note means "not yet reviewed").

For each flagged file, decide whether it:

- Should be deleted or archived
- Should have `unlisted: true` frontmatter added (Docusaurus v3+), if it must stay linkable from other pages
- Needs a matching `id:` in the frontmatter
- Belongs in `sidebars.js` but was accidentally left out or commented out

This utility highlights potential issues — it's up to you to decide what belongs in our published documentation.

## snipsync-coverage

`bin/report-snipsync-coverage.js` (run via `yarn report:snipsync-coverage`) reports how much of the SDK code in `docs/`
comes from Snipsync. Code that Snipsync pulls from a sample repository is built in that repository's CI. Code written
into a page by hand isn't compiled anywhere, so the percentage is the share of SDK code we know builds.

The headline counts non-blank lines inside fenced code blocks tagged with an SDK language: Python, TypeScript or
JavaScript, Go, Java, C#, Ruby, PHP, and Rust. A second line counts every block except mermaid diagrams. A block
counts as synced when it sits between `SNIPSTART` and `SNIPEND` markers, in either the `<!-- -->` or the `{/* */}` form.

Quickstart pages show code with the `<CodeSnippet>` component. When its children are a Snipsync block, the fenced block
inside counts as synced. When the code is written into the element, as a template literal (`` {`...`} ``) or plain text,
it counts as hand-written code in the element's `language`. Without this, moving a quickstart off Snipsync and back
into a template literal wouldn't change the numbers.
The source link Snipsync writes above a block isn't counted as code, but its URL is how the report attributes synced
lines to a source repository.

The report breaks the numbers down by section (the top-level directory under `docs/`, with `develop/` split by SDK), by
language, and by source repository.

```bash
yarn report:snipsync-coverage                                       # the working tree
yarn report:snipsync-coverage --ref <ref>                           # docs/ at a commit, without a checkout
yarn report:snipsync-coverage --base origin/main                    # what this branch changes
yarn report:snipsync-coverage --history --since 2026-01-01 --every month   # the trend, as CSV
```

Add `--json` or `--markdown` to any of the first three. `--history` samples the last commit in each day, week (the
default), or month on the first-parent history of `origin/main` (or `--branch`), oldest first.

The Snipsync Coverage workflow runs the comparison on every pull request that changes `docs/`, writes it to the job
summary, and keeps one PR comment up to date. It only comments when the SDK line counts change. On `main` it writes the
current numbers to the job summary. Nothing is stored. The numbers depend only on the files in `docs/`, so `--history`
rebuilds the trend whenever you need it.

The code block parser lives in `bin/code-blocks.js`, so other scripts that need to tell synced code from hand-written
code can share it.

## callouts

`bin/report-callouts.js` (run via `yarn report:callouts`) reports how `docs/` uses callouts: admonitions such as
`:::note` and `:::caution[Title]`, and the `<ReleaseNoteHeader>` component. It counts admonitions by keyword and by
keyword and title, and counts which `ReleaseNoteHeader` props pages set and which release stage each one renders. Use
it to find every instance of a callout before changing how it renders, and to confirm a migration moved all of them.

Counts are source-level: an admonition in a partial counts once, however many pages import it. Callouts inside fenced
code blocks and comments aren't counted. Pages under `docs/internal/` aren't counted either, because they exist to
show how callouts render. Update them by hand when a migration changes callout syntax.

The report reads only `docs/`. Two components in `src/` render admonitions through `<Admonition>` and need checking by
hand when admonition styles change:
`src/components/elements/Tables/JsonTable.js` and `src/components/Demos/ServerlessWorker/ServerlessWorkerDemo.js`.

```bash
yarn report:callouts                                         # the working tree
yarn report:callouts --ref <ref>                             # docs/ at a commit, without a checkout
yarn report:callouts --base origin/main                      # what this branch changes
yarn report:callouts --where 'caution[Currently in: Pre-release]'   # file:line of every match
```

Add `--json` to any of them. `--where` takes a keyword (`note`), a keyword and title (`info[Summary]`, matched without
regard to case), or `ReleaseNoteHeader`. It's a report, not a check: it always exits 0 unless it can't run, and nothing
is stored.

The unlisted page at `/internal/callouts` (`docs/internal/callouts.mdx`) renders each callout type and syntax form, and
`tests/playwright/callouts.spec.ts` screenshots it in both color modes at desktop and phone widths. See
[visual-comparison](#visual-comparison).

## docs-outputs

`bin/report-docs-outputs.js` (run via `yarn report:docs-outputs`) counts the docs team's outputs for one fiscal year, by
quarter, for DevRel's planning spreadsheet, which tracks each team's outputs by quarter. It prints a quarter-by-output
table and an itemized ledger with the pull request, author, and merge date of each counted item. The ledger also lists
what it left out and why.

Temporal's fiscal year starts on February 1. FY27 runs from 2026-02-01 to 2027-01-31, and its quarters are Feb–Apr,
May–Jul, Aug–Oct, and Nov–Jan. The counts come from the first-parent history of `origin/main`, so a pull request counts in
the quarter it merged. Run `git fetch origin main` first, or pass `--branch <ref>` to count another branch.

| Output                                | What counts                                                                                                                                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Opinionated Guides & Patterns         | New pages under `docs/guides` and `docs/design-patterns`.                                                                                                                                   |
| Best Practices & Troubleshooting      | New pages under `docs/best-practices` and `docs/troubleshooting`.                                                                                                                           |
| Agent Surfaces & Tools                | The items in `agentSurfaces` in `bin/docs-outputs.json`, each counted when its first pull request merged.                                                                                   |
| Automated Checks & Content Generation | New workflow files in `.github/workflows`, except reusable workflows that run only when another workflow calls them (`on: workflow_call`) and the support workflows in `excludedWorkflows`. |

A new page is an added `.md` or `.mdx` file. Section index pages (`index.mdx`) and partials don't count. A page moved
within an output's sections doesn't count again: `serverless-workers.mdx` became `serverless-workers/aws-lambda.mdx` in
#4628 and counts once, for #4445, which added it. A page moved in from another section counts, because it's new to that
output. A move is a rename that git detects, or a page added under the same name as a page the same commit deleted.

Pages added by the pull requests in `pageWeights` count at the weight set there. #4723 and #4746 imported existing pages
when they created the Guides and Design Patterns sections, so those pages count at 0.2 each. The table rounds each cell,
and each total is the rounded raw sum, so a total can differ from the sum of its rounded cells.

The script can't find agent surfaces from file paths, so you list them by hand. When one merges, add an entry to
`agentSurfaces` with a short name and its pull request numbers. Something built across several pull requests is one entry. An entry whose pull requests haven't
merged yet is listed as not counted.

```bash
yarn report:docs-outputs FY27                         # table and ledger, through today
yarn report:docs-outputs FY27 --through 2026-12-14    # stop counting after a date
yarn -s report:docs-outputs FY28 --tsv | pbcopy       # the table, for the sheet
yarn report:docs-outputs FY27 --json
```

`--tsv` writes the Q1–Q4 and Total rows to stdout, one column per output in the sheet's order, and writes the row and
column labels to stderr, so `pbcopy` gets only the numbers. `yarn -s` leaves out yarn's own output. Paste the numbers at
the Q1 cell under Opinionated Guides & Patterns. A quarter that hasn't started is blank.

The FY27 numbers were first counted by hand, and `yarn report:docs-outputs FY27 --through 2026-12-14` matches that count:
Opinionated Guides & Patterns 13 (12.8 raw), Best Practices & Troubleshooting 14, Agent Surfaces & Tools 10, and
Automated Checks & Content Generation 21.

It's a report, not a check: it always exits 0 unless it can't run, and nothing is stored.

## validate-redirects

`bin/validate-redirects.js` (run via `yarn check:redirects`) checks the `redirects` in `vercel.json` for rules that
can't work as written. It runs in the Check Redirects workflow on every pull request and fails on findings.

Vercel compiles each `source` with path-to-regexp 6.1.0 and applies the first rule that matches. The script uses that
same library, installed as the `vercel-path-to-regexp` dependency, so a rule matches in the script exactly when it
matches in production. It builds the set of URLs the site serves from `docs/`, `src/pages/`, and `static/` (using the
same URL resolution as the `markdown-pages` plugin), not from `build/`.

| Check                     | What it finds                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------ |
| `invalid-pattern`         | A source that doesn't compile.                                                                         |
| `source-no-leading-slash` | A source that doesn't start with `/`.                                                                  |
| `source-trailing-slash`   | A source ending in `/`. Vercel redirects `/x/` to `/x` before matching, so it never matches.           |
| `source-fragment`         | A source containing `#`. Browsers never send the fragment.                                             |
| `glued-param`             | `/foo:path*` instead of `/foo/:path*`, which matches only text appended to `foo`, never `/foo/bar`.    |
| `relative-destination`    | A destination with no leading `/` or scheme, which resolves against the requested URL.                 |
| `undefined-param`         | A destination that uses a `:name` the source doesn't define.                                           |
| `duplicate-source`        | The same source twice. The later rule never runs.                                                      |
| `shadowed`                | A rule whose every match is already claimed by an earlier rule, such as `/cookbook` after `/cookbook/:path*`. |
| `redirect-loop`           | A rule that loops back on itself or takes more than 10 hops.                                           |
| `hides-live-page`         | A source that is a page the site serves, which makes the page unreachable.                             |
| `broken-destination`      | A destination that, after following further redirects, isn't a page the site serves.                   |

A parameterized rule such as `/foo/:path*` also matches `/foo`, so it shadows any later rule for `/foo`. Put the more
specific rule first.

Pages from the `ai-cookbook/` repository are cloned at build time, so `/ai/cookbook/*` destinations, tag pages, and
Vercel functions are treated as served without being verified. The script does not check that a destination's `#anchor`
exists on the page.

Known, accepted findings are recorded with a note in `bin/redirect-baseline.json`. The check also fails on baseline
entries that no longer match a finding. Regenerate the baseline with
`node bin/validate-redirects.js --update-baseline`, then fill in the note for each new entry. `--json` prints the
findings as JSON.

`bin/check-redirects-for-moved-pages.js` is a separate check: it uses the same matcher to fail a pull request that moves
or deletes a docs page without adding a redirect.

`api/markdown-not-found.js` uses the same matcher at request time, so a redirect for a page path also covers the page's
`.md` URL. Don't add a separate `.md` rule unless a wildcard rule would catch the `.md` URL first. See
[Moved pages](./MARKDOWN_PIPELINE.md#moved-pages).

## check-index-slugs

`bin/check-index-slugs.js` (run via `yarn check:index-slugs`) reports docs pages whose URL ends in `/`. It runs in the
Check Index Slugs workflow on pull requests that change `docs/` and fails on findings.

Docusaurus gives a category index doc a URL ending in `/` unless its frontmatter sets `slug`. A category index is
`index.md(x)`, `README.md(x)`, or a file named after its folder, such as `event-history/event-history.mdx`.
`docusaurus.config.js` leaves `trailingSlash` unset, so the slash ends up in the page's canonical link, `og:url`,
sitemap entry, JSON-LD, and every sidebar and breadcrumb link to it. `vercel.json` sets `"trailingSlash": false`, so
each of those URLs redirects (308) to the same path without the slash.

The check prints the fix for each page: add a `slug`, or remove the trailing slash from the existing one. Docusaurus
writes the page to the same `<path>/index.html` file either way, so the URL the page is served at doesn't change and no
redirect is needed.

The script computes each URL with Docusaurus's own slug function, so it matches the build, including number prefixes and
relative slugs. There's no baseline file, because Vercel redirects every trailing-slash URL and no page should have
one. Two pages keep the slash:

- `docs/index.mdx`, served at `/`.
- `/ai/cookbook/`, the root page of the `ai-cookbook` docs instance. A `slug` can't remove the slash from the root of
  a docs instance, and the files are synced from another repository, so the check skips `ai-cookbook/`.

```bash
yarn check:index-slugs                       # report
node ./bin/check-index-slugs.js --json       # machine-readable
```

## check-snipsync-markers

`bin/check-snipsync-markers.js` (run via `yarn check:snipsync-markers`) reports Snipsync markers in `docs/` that
Snipsync would skip. It runs in the Check Snipsync Markers workflow on pull requests that change `docs/` and fails on
findings.

Snipsync accepts two marker styles: `<!--SNIPSTART id-->` with `<!--SNIPEND-->`, and `{/* SNIPSTART id */}` with
`{/* SNIPEND */}`. A snippet has to open and close in the same style. When it doesn't, `yarn snipsync` logs "mismatched
end marker", skips the snippet, and exits 0. The code block stops refreshing and drifts from its source repository
without anything failing.

The check also reports a `SNIPSTART` opened inside another snippet, a `SNIPSTART` with no `SNIPEND` by the end of the
file, and a `SNIPEND` outside any snippet. It prints the fix for each finding. It reads only the pages, so it needs no
sample repositories or network access, and it has no baseline file.

```bash
yarn check:snipsync-markers                       # report
node ./bin/check-snipsync-markers.js --json       # machine-readable
```

## generate-diagrams

`bin/generate-diagrams.js` (run via `yarn generate:diagrams`) renders the architecture diagrams defined in
`bin/diagrams/definitions/` to `static/diagrams/`. Each definition produces `<name>.svg` for the light theme and
`<name>-dark.svg` for the dark theme. A page shows them with `<CaptionedImage src=... srcDark=...>`, and an MDX comment
above the component names the definition file. Each SVG also has a comment naming its definition.

Each definition file lays out one diagram with the helpers in `bin/diagrams/lib.js`: `panel`, `region`, `box`,
`cylinder`, `connectors`, `note`, and `legendItem`. That module also holds the fonts and the light and dark color
themes. To change a diagram, edit its definition and regenerate. Don't edit the SVGs by hand: the next run overwrites
them. `--check` reports SVGs that don't match their definitions. It doesn't run in CI, so run it before you push a
diagram change.

The script renders labels as outlines with `satori`, because an SVG loaded through `<img>` can't use the site's web
fonts. When a diagram's content changes, update the page's `alt` text, because screen readers read the diagram from it.

```bash
yarn generate:diagrams                      # render every diagram
yarn generate:diagrams temporal-cluster     # render one, by definition file name
yarn generate:diagrams --check              # fail if an SVG doesn't match its definition
```

## visual-comparison

The `visual-comparison` label triggers the visual comparison workflow on the PR. The workflow will do the following:

1. Stands up an instance of the docs site and using Chromium to simulate a browser
2. Takes screenshots of every page of the docs. This is done in parallel with four shards.
3. Compares the screenshots against a baseline, which is taken by the `screenshot-capture` workflow weekly on Sunday.
4. Flags any significant deviation from the expected visual result using `playwright` snapshot testing.

Pages left out of the sitemap, such as unlisted pages, aren't in step 2. `tests/playwright/callouts.spec.ts` covers the
unlisted callout fixture at `/internal/callouts` separately, in light and dark mode at desktop and phone widths, so a
change to callout styles shows up as four focused screenshots. A new spec has no baseline until Screenshot Capture runs
on `main` after it merges. Run that workflow by hand when you need the baseline sooner.

This is useful when you make a change to the docs site that touches the `yarn.lock` file, since changes in the
dependencies may alter the CSS load order and cause unexpected changes even if you didn't make any specific CSS changes.

## perf

`bin/perf.js` runs before-and-after performance tests on a fixed sample of docs pages and keeps the results in the
repository, so a change can be checked against an earlier run and later regressions show up against the same baseline.
It has three commands:

- `yarn perf:run` runs Lighthouse through the
  [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/get-started) on every page in
  `bin/perf-pages.json`, mobile and desktop, five times each. It writes the medians, every run's key numbers, and the
  main-thread time of each third party to `perf/runs/<date>-<label>.json`.
- `yarn perf:compare` compares two saved runs and prints the changes that are bigger than run-to-run noise as Markdown.
- `yarn perf:field` reads up to 25 weeks of Chrome real-user data from the
  [CrUX History API](https://developer.chrome.com/docs/crux/history-api) for the whole site and each sample page, and
  writes it to `perf/field/<date>.json`.

Lab runs show what a change does to page weight, blocking time, and third-party cost right away. Real-user data shows
whether readers noticed. It's the only source for interaction delay (INP), but each value covers the previous 28 days,
so a change takes about four weeks to show in full.

### Set up

Both APIs use one Google Cloud API key with the **PageSpeed Insights API** and the **Chrome UX Report API** enabled.
Neither needs billing. Create the key under **APIs & Services → Credentials**, restrict it to those two APIs, and export
it as `PSI_API_KEY`. Don't commit it.

### Usage

```bash
yarn perf:run --label before-gtm                       # all sample pages on production (about 20 minutes)
yarn perf:run --label after-gtm
yarn perf:compare                                      # the two most recent runs
yarn perf:compare perf/runs/A.json perf/runs/B.json    # two specific runs; --all shows every metric
yarn perf:field                                        # latest real-user values and a whole-site trend
yarn perf:field --change 2026-12-01                    # averages before and after a change shipped
```

`perf:run` also takes `--base <url>` to test a preview deployment, `--pages /a,/b` to test some of the sample,
`--runs N`, and `--form-factors mobile`. PageSpeed loads pages from Google's servers in the US, so the URL must be
public: a preview behind Vercel deployment protection can't be tested. Because the test runs as a US visitor, the
consent banner applies its opt-out default and the marketing tags load, as they do for most readers.

`perf:compare` counts a change only when it clears a size threshold for that metric (for example, blocking time must
move by at least 100 ms and 20%) and the two sets of runs don't overlap. Lab timings swing widely between loads of the
same page, mostly because third-party tags do different amounts of work each time: the Reddit pixel took anywhere from
70 ms to 1.9 s. So paint times, blocking time, and main-thread work also need at least five runs on each side. With
fewer, compare lists them as possible changes and doesn't count them. Byte and request counts are steadier and need no
minimum. Compare also lists third parties that appeared on more or fewer pages, which is the clearest signal after a
Tag Manager change.

Compare warns when the runs used different Lighthouse versions, because PageSpeed upgrades Lighthouse from time to time
and that alone moves the numbers. `--fail-on-worse` exits 1 when any metric got worse.

PageSpeed answers a repeat request for a URL it's testing or just tested with the same cached result. Within a run,
`perf:run` tests each page and form factor one run at a time and asks again when a result's `fetchTime` repeats. It
can't see another run's requests, so don't start two runs of the same pages at once.

### Work

- The Weekly Performance Check workflow (`.github/workflows/perf-weekly.yml`) runs the full sample against production
  every Monday at 13:00 UTC, reads the real-user data, and opens a pull request that adds both to `perf/runs` and
  `perf/field`. It compares each week with the previous weekly run, and the pull request title says how many metrics got
  worse. Merge it to keep the record. A week that isn't merged stays on the `perf-weekly/results` branch with the next.
  Run it on demand from the Actions tab.
- Take a run with a descriptive label before a change that could affect performance, and another after it ships. Commit
  both run files with the change, or in a follow-up pull request.
- Run `yarn perf:field --change <date>` about four weeks after a change ships to see its effect on real readers.
- Keep the page list stable. Add pages rather than swapping them, because a run only compares with runs of the same
  pages. Most sample pages don't get enough traffic for page-level real-user data, so `perf:field` reports the whole
  site and the busiest pages only.
