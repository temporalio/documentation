# LLM Markdown Pipeline

Serves a clean Markdown version of every docs page at `/<path>.md` (next to the rendered
`/<path>` HTML) for LLM ingestion and search indexing. An LLM — or the on-page "View as
Markdown" / "Copy for LLM" buttons — can fetch `/workflows.md` and get readable Markdown
instead of the raw MDX source (imports, JSX components, frontmatter).

## Architecture

Generation happens **at build time, written directly into the build output directory**
(`outDir`), alongside the generated HTML. There are no committed `.md` artifacts and nothing
in `static/` — the files are produced fresh on every build and deployed as-is. Vercel already
serves `/(.*)\.md` with a `noindex` header (see `vercel.json`).

One registered Docusaurus plugin (in `docusaurus.config.js`) owns the build integration:

**`plugins/markdown-pages`** — a `postBuild({ outDir })` hook that walks `docs/`, resolves each
page's URL path, runs the MDX through the transformer, and writes `outDir/<url-path>.md`. Pages
with an `llm_exclude` frontmatter field are skipped (it writes the exclusion message instead).
Each generated `.md` opens with a YAML frontmatter block (see [Frontmatter](#frontmatter)),
then the H1 and an agent directive blockquote under it (see [Agent discovery](#agent-discovery)). The same pass produces three things from one transform of
each page:

| Output | What it is |
| --- | --- |
| `outDir/<url-path>.md` | Per-page clean Markdown |
| `outDir/llms.txt` and `outDir/<section>/llms.txt` | Structured index, llmstxt.org format |
| `outDir/llms-full.txt` | Every page's text concatenated, each with a `Source:` URL |

`llms-full.txt` is for pipelines that ingest the whole corpus and chunk it themselves, so each
entry carries its source URL and the file is ordered deterministically. Note that
`llms-full.txt` is **not** part of the [llms.txt specification](https://llmstxt.org/) — it's a
widely followed convention, so there's no format to conform to beyond what consumers expect.

This all used to be split with `docusaurus-plugin-llms`, which ran a second, less complete MDX
transform over the same source. That produced `llms-full.txt` with no source URLs, thousands of
leaked `:::` and JSX artifacts, and deprecated `tctl-v1` content that `excludePaths` couldn't
reach, since that option belongs to this plugin. Generating everything from one transform keeps
a single exclusion list and a single definition of "clean."

The **transformer** (`scripts/mdx-to-md.mjs`) is the engine `markdown-pages` calls. It is a
standalone, **zero-dependency** ES module, separately unit-tested, so its behavior can be
verified in isolation from a full site build.

```
docs/**/*.mdx ──(postBuild)──▶ markdown-pages plugin ──▶ transformMdx() ──┬─▶ outDir/<path>.md
                                                          (mdx-to-md.mjs) ├─▶ outDir/llms.txt
                                                                          │   outDir/<section>/llms.txt
                                                                          └─▶ outDir/llms-full.txt
```

> **Note: `.md` files only exist after a production build.** Generation runs in the `postBuild`
> hook, which fires on `yarn build` but **not** on `yarn start`. The dev server skips it on
> purpose — `yarn start` optimizes for fast hot-reload authoring, and the `.md` files are derived
> build output, not authoring input. So `http://localhost:3000/<path>.md` will 404 under
> `yarn start`; to preview the `.md` output locally, run `yarn build && yarn serve`. (To inspect
> a single page's conversion without a full build, run `transformMdx` on it directly — that's what
> the unit tests do.)

## Moved pages

When you move a page, add a redirect for the page path only. A `.md` URL follows it automatically: `/cloud/limits.md`
redirects to `/evaluate/cloud/limits.md` because `/cloud/limits` redirects to `/evaluate/cloud/limits`.

Redirect rules in `vercel.json` match page paths, so the rule for `/old` never matches `/old.md`. Instead, a rewrite
sends every `.md` request that has no file to `api/markdown-not-found.js`. That function follows the `vercel.json`
redirects for the page path, using the same matcher as `yarn check:redirects` (`bin/redirect-utils.js`), and returns a
308 to the destination's `.md` (307 if a rule on the way sets `permanent: false`). When nothing matches, or the
destination has no `.md` (it's off the site, a file, or a generated tag page), it returns a Markdown 404 that links to
`llms.txt` and the sitemap.

Vercel applies redirects before it looks for files, so a wildcard rule can match a `.md` URL before the function sees
it. `/docs/:path*` to `/:path*` carries `.md` through to the destination, which works. A page renamed inside a
wildcard's range needs its own `.md` rule placed before the wildcard. For example, `/ai-cookbook/basic-python.md` has a
rule because `/ai-cookbook/:path*` would otherwise send it to `/ai/cookbook/basic-python.md`, which doesn't exist.

## Design principles

- **Output, not source.** Generated `.md` lives in the build output (`outDir`), never in the
  repo. `build/` is already gitignored; nothing else needs ignoring.
- **Build-integrated.** The work runs inside the normal `docusaurus build` via the plugin's
  `postBuild` hook — no separate prebuild step, no manual generation in CI.
- **Zero-dependency transformer.** `scripts/mdx-to-md.mjs` uses only Node built-ins. The
  CommonJS plugin loads this ES module via dynamic `import()`.
- **Line-oriented state machine, not an AST.** The transformer understands JSX block
  boundaries by scanning lines — pragmatic given this repo's structured component patterns.
  If deeply nested JSX ever outgrows it, the upgrade path is `unified` + `remark-mdx`.
- **Component logic lives centrally in the transformer**, via a registry mapping each
  component name to a string strategy *or* a handler function. We deliberately did **not** put
  a `.toMarkdown()` method on the React components: the line parser has no evaluated prop tree,
  and the components are React-runtime coupled (hooks, `fetch`, Docusaurus context).
  Data-driven components resolve their source directly — e.g. `<JsonTable>` reads
  `static/json/*.json` rather than going through the component.
- **Runs after snipsync.** Code blocks are populated by the scheduled `snipsync` GitHub Action,
  which commits results to `main`. By build time the committed `.mdx` already has code, so the
  transformer sees populated snippets without running snipsync itself.

## Files

| Path | Purpose |
|------|---------|
| `plugins/markdown-pages/index.js` | **Production integration.** `postBuild` hook: walks `docs/`, resolves URL paths, calls the transformer, writes `outDir/<path>.md`. Honors `llm_exclude`. |
| `plugins/markdown-pages/frontmatter.js` | Builds the YAML frontmatter block and canonical URL for each `.md`. Unit-tested in `frontmatter.test.js`. |
| `scripts/mdx-to-md.mjs` | **The transformer.** Exports `transformMdx()` + parsing helpers and `COMPONENT_REGISTRY`. Zero-dependency ES module. |
| `scripts/component-handlers/data-tables.mjs` | Handler for `<JsonTable>` — resolves a `static/json/*.json` file into a Markdown table. |
| `scripts/component-handlers/integrations.mjs` | Handler for `<IntegrationsGrid>` — reads `src/components/IntegrationsGrid/integrations-data.json`, filters by the `defaultSdks` prop, and emits a Markdown list. |
| `scripts/component-handlers/sdk-overview-cards.mjs` | Handler for `<SdkOverviewCards>` — reads `src/data/sdk-versions.json` for version numbers and emits a Markdown list, one bullet per SDK. |
| `scripts/component-handlers/hero.mjs` | Handler for the homepage hero cards (`<ActionCard>` / `<CommunityCard>`) — parses `title`/`href` props and children into a Markdown link-list item. Copy lives in `docs/index.mdx`; layout wrappers strip generically. |
| `scripts/component-handlers/cards.mjs` | Handler for `<QuickstartCards>` / `<PatternCards>` — parses the inline `items={[{href,title,description}]}` prop into a Markdown link list. |
| `scripts/component-handlers/event-history-walkthrough.mjs` | Handler for the Event History walkthrough demos (`<CodeToCommandsDemo>` etc. + `<WalkthroughStep>`/`<WalkthroughCommand>`/`<WalkthroughEvent>`) — renders each authored step to a `#### Step N` heading with its Command/Event ledger entries. |
| `scripts/audit-components.mjs` | Inventory/coverage tool. Scans all docs, reports per-component coverage, writes `readme/COMPONENT_REGISTRY.md`. |
| `api/markdown-not-found.js` | Vercel function for `.md` URLs with no file. Redirects a moved page's `.md` to its new `.md` (see [Moved pages](#moved-pages)); otherwise returns a Markdown 404. |
| `src/components/LLMActions/LLMActions.tsx` | On-page actions (Copy, View as Markdown, Open in ChatGPT/Claude). Points at the generated `/<path>.md` (not the raw MDX). |
| `tests/` | Zero-framework test suites. Fixtures in `fixtures/docs/`, golden snapshots in `tests/snapshots/`. |
| `COMPONENT_REGISTRY.md` | Generated coverage report under `readme/` (intentionally *not* under `docs/`, so it is never published). |

## How the transformer works

`transformMdx(mdxContent, { sourceFile, projectRoot })` returns `{ markdown, warnings }`. It
parses frontmatter (emitting `title` as an H1; the plugin writes the rest of the metadata into the
`.md` frontmatter), then runs a line-oriented state machine that:

1. Suspends all JSX parsing inside fenced code blocks (``` / ~~~).
2. Strips `import` / `export` statements and `{/* MDX comments */}`.
3. Converts admonitions (`:::note`, `:::tip`, `:::caution`, `:::danger`, `:::info`,
   `:::warning`) into labeled blockquotes.
4. Dispatches recognized components to their strategy (see below).
5. Strips `{#anchor}` suffixes from headings.
6. For unknown PascalCase JSX, strips the tag and records a warning, preserving inner text. Its
   detection regexes are anchored to whole lines, so inline generics in prose (`Foo<Bar>`) and
   placeholders (`<ID>`) are left untouched.

Nested content (tab bodies, `<details>`, release-note bodies, setup-step prose, transcluded
files) is handled by recursively calling `transformMdx` on the inner content.

`projectRoot` (passed by the plugin as `context.siteDir`) lets data-driven strategies read
`static/json/*.json` and resolve `@site/...` transclusion targets.

## Component coverage

Each component maps to a strategy in `COMPONENT_REGISTRY` (in `scripts/mdx-to-md.mjs`). Run
`node scripts/audit-components.mjs` to regenerate `readme/COMPONENT_REGISTRY.md` with current counts.

| Component(s) | Strategy | Output |
|---|---|---|
| `Tabs` / `TabItem` | `tabs` / `tabitem` | All tabs flattened, each under a **bold label** header |
| `SdkTabs` / `SdkTabs.<Lang>` | `sdk-tabs` | Same, with language labels (`DotNet` → **.NET**). Each slot is transformed for its own SDK, so `SdkOnly`/`SdkTerm` inside it resolve for that SDK |
| `SdkOnly` | `sdk-only` | Kept (tags removed) or dropped for the page's SDK. Works as a block (open and close tags on their own lines) or inline within a line |
| `SdkTerm` | `sdk-term` | Inline: replaced with the page SDK's value from `SDK_TERMS` (`src/constants/sdkData.js`), in backticks for code terms |
| `SdkScope` | `sdk-scope` | Wrapper stripped; the body is transformed for the `sdk` prop's SDK |
| `CodeSnippet` | `code-snippet` | Fenced code block using the `language` prop; a Snipsync body passes through as Markdown |
| `CaptionedImage`, `EnlargeImage`, `Components.CaptionedImage` | `captioned-image` | `![alt or caption or title](src)` |
| YouTube/`<iframe>` embeds (often in a styled `<div>`) | strip | Removed; keep a markdown Watch link in surrounding tip/prose for LLMs |
| `CallToAction` | `call-to-action` | `- [h3 title](href): p description` |
| `ReleaseNoteHeader` | `release-note-header` | `> **Public Preview** — Go, Java…` availability note + body blockquote. The self-closing form (`<ReleaseNoteHeader … />`) emits just the note and leaves the page body intact. |
| `RelatedReadContainer` / `RelatedReadItem` | `related-read-container` / `related-read-item` | `**Related:**` Markdown link list |
| `RelatedReadList` | `related-read` | Link list from the `readList` prop |
| `ToolTipTerm` | `tooltip-term` | Inline: replaced with the bare `term` text |
| `ForOs` | `for-os` | Every OS variant kept. Block: a `**Windows:**` label line before the children. Inline: adjacent variants grouped as `(**Windows:** PowerShell; **macOS and Linux:** terminal)` |
| `SetupSteps` / `SetupStep` | `setup-steps` / `setup-step` | Prose children plus code extracted from the `code={…}` JSX prop or `<CodeSnippet>` children |
| `JsonTable` | `json-table` | Markdown table resolved from the referenced `static/json/*.json` |
| `IntegrationsGrid` | `integrations-grid` | Markdown list resolved from `integrations-data.json`, filtered by the `defaultSdks` prop |
| `SdkOverviewCards` | `sdk-overview-cards` | Markdown list — one bullet per SDK with its version (from `src/data/sdk-versions.json`), developer guide link, and API reference link |
| `ActionCard` / `CommunityCard` | `hero-card` | Homepage hero cards → `- [title](href): description` link-list item (copy authored in `docs/index.mdx`) |
| `HeroWrapper`, `HeroHeader`, `HeroSection`, `HeroContent`, `HeroActions`, `HeroCta`, `CommunityCards` | `strip-tag` | Homepage hero layout wrappers — stripped to their inner Markdown (headline + intro prose) |
| `QuickstartCards`, `PatternCards` | `cards` | Markdown link list parsed from the inline `items={[{href,title,description}]}` prop |
| `ZoomPanPinch` | `transparent` | Wrapper stripped; inner content passed through |
| `DocCardList`, `CardList`, `LandingCard`, `ThemedImage`, `SdkSvg`, `CloudRegionCount`, `RetrySimulator`, `ServerlessWorkerDemo`, `OperationsTable`, `InvitationContent` | `strip-block` | Removed entirely (visual/dynamic, no extractable text) |
| `DL`, `DT`, `DD`, `DefinitionList`, `AnnotatedCode` | `strip-tag` | Tags stripped, text content kept |
| `details` / `summary` | `details` / `summary` | `<summary>` becomes a heading; body expanded inline |

**Transclusion.** Components imported from a Markdown file
(`import AWSRegions from '@site/docs/.../awsregions.md'`) are inlined: when `<AWSRegions />` is
encountered on a line of its own, the referenced file is read and transformed in place. That
works at the top level and inside nested bodies (tab items, `<details>`, release notes), which
inherit the page's imports. These show as `transclude` in the audit. Underscore-prefixed files
and folders (`_partial.mdx`, `docs/develop/_shared/**`) are partials: like Docusaurus, the
plugin doesn't publish them as pages of their own (`plugins/shared/docsRouting.js`).

**SDK context.** A page under `docs/develop/<id>/` renders for that SDK, and so does every
partial it transcludes. `<SdkOnly>` and `<SdkTerm>` resolve for that SDK, with the same rules as
the React components (`src/utils/sdkContent.js`), so each SDK's `.md` contains only its own text.
An `<SdkTabs>` slot or an `<SdkScope sdk="...">` sets the SDK for its body. Used outside any
SDK context, these components produce a transform warning (and the site build fails on the
React side).

**Audit false positives.** `scripts/audit-components.mjs` may list non-components (type
generics in code examples like `SayHelloWorkflow`, CLI placeholders like `<ID>`). The
transformer itself is safe from these — its detection is anchored to whole lines.

### Adding a new component

1. Add `ComponentName: "strategy"` to `COMPONENT_REGISTRY` in `scripts/mdx-to-md.mjs`.
2. If an existing strategy fits, you're done. Otherwise add a state branch in `transformMdx`,
   or — for data-driven components — a handler function under `scripts/component-handlers/`.
3. Add a unit test in `tests/test-mdx-to-md.mjs` (and a `validStrategies` entry if the strategy
   name is new).
4. Run `node scripts/audit-components.mjs` to refresh coverage.

**Keep handlers and components in sync.** When a handler reproduces content or logic that also
lives in the React component (data-driven components like `JsonTable` or `IntegrationsGrid`), add
a cross-reference comment in *both* files — a `⚠️ LLM MARKDOWN PIPELINE` comment in the component
pointing at the handler, and a `Component:` line in the handler pointing back — so a future change
to one prompts updating the other. Components transformed generically (e.g. `Tabs`,
`CallToAction`, and the homepage hero cards) have no separate source of truth and don't need this
— the copy lives in the MDX and the handler reads it straight from the page.

### Known limitation: content/logic duplicated between components and handlers (follow-up)

One handler currently re-expresses something that also lives in the React component, which
means two places to keep in sync. This is a known issue to be addressed in a follow-up; the
cross-reference comments above are an interim guard, not the fix.

- **`IntegrationsGrid` — duplicated logic.** The data is already shared
  (`integrations-data.json`), but the default-view filter/sort in
  `scripts/component-handlers/integrations.mjs` (`selectIntegrations`) mirrors the filtering in
  `src/components/IntegrationsGrid/index.tsx`. The intended fix is to extract that filtering into
  a shared, framework-agnostic module that both import (the pattern already used by
  `src/constants/featureReleaseTypes.js`).

Not affected: `SdkOverviewCards`, `SdkGuideLinks`, and `SdkTabs` (the SDK list comes from
`src/constants/sdkData.js`, which has no icon imports, so the handlers and components share it),
`JsonTable` (shared JSON data; only the render *format* differs), and
`QuickstartCards`/`PatternCards` (content lives in the MDX `items` prop — a single source).

## Testing

```bash
node tests/run-all.mjs        # all suites
```

- `tests/test-mdx-to-md.mjs` — unit tests for the transformer + helpers, plus snapshot tests
  against `fixtures/docs/*`. To accept intentionally-changed output, delete the relevant
  `tests/snapshots/*.snap.md` and re-run (regenerates on first run).

Fixtures in `fixtures/docs/` are copies of representative real pages (multi-language tabs,
admonitions, prose) used to keep snapshots stable as the live docs change.

During a real build the `markdown-pages` plugin logs a count of transform warnings
(`[markdown-pages] Generated N clean markdown files, … M transform warnings`), which surfaces
any unknown components in the live docs.

## Frontmatter

Each generated `.md` starts with a YAML frontmatter block so an agent can read the page's
metadata without parsing the body:

```yaml
---
title: Versioning - Python SDK
description: One sentence from the page's description field.
canonical: https://docs.temporal.io/develop/python/workflows/versioning
last-updated: '2026-11-20'
---
```

| Key | Source |
| --- | --- |
| `title` | Page `title` with its `section_title` appended, the same title as the HTML `<title>` and `llms.txt` |
| `description` | Page `description` |
| `canonical` | The HTML page the `.md` was made from; `/` for the homepage |
| `last-updated` | The page's last significant change (see [Last updated dates](#last-updated-dates)) |

A key with no value is left out. `last-updated` is hyphenated because that's the key
agent-readiness checks such as ora.ai's `markdown-frontmatter` look for. The H1 stays in the body
because those checks also expect a top-level heading. `llms-full.txt` has no frontmatter; each entry
keeps its `Source:` URL and description blockquote.

`plugins/markdown-pages/frontmatter.js` builds the block with `js-yaml`, which quotes values that
need it (a `: ` in a title, a date-like string). Until 2026-12-03 the description was a blockquote
under the H1 and the date led the agent directive blockquote.

## Agent discovery

An agent should be able to find `/llms.txt` and the `.md` convention from any page, no matter
which channel it reads. Different tools read different channels, so the same two facts are
published in four places:

| Channel | Where it lives | Read by |
| --- | --- | --- |
| HTTP `Link` header | `vercel.json` (sitewide) | Clients that inspect response headers |
| `<link rel="alternate" type="text/markdown">` | `MarkdownAlternateLink.tsx`, per page | Crawlers that parse `<head>` |
| Visually hidden body text | `AgentDirective.tsx`, per page | Scrapers that read rendered body text |
| Blockquote under the H1 | `markdown-pages` plugin, per `.md` file | Agents that fetch the `.md` directly |

The last two exist because header and `<head>` metadata is invisible to anything that only
looks at page content, which is what most agent pipelines do. Automated audits of agent
readiness check body content specifically.

`AgentDirective` is hidden with the clip-rect pattern rather than `display: none`, which some
scrapers strip along with the text. It carries `aria-hidden="true"` to stay out of screen
reader output and `data-nosnippet` to stay out of search result snippets.

**Algolia:** the DocSearch crawler config is managed in the Algolia Crawler dashboard, not in
this repo. If directive text ever shows up in search results, add `.agentDirective` to the
crawler's `excludeSelectors` (or narrow the `recordExtractor` content selectors) and recrawl.

### Search endpoint

Three of these channels also advertise the `/api/retrieve` search endpoint, as part of an
experiment in whether agents find and use it. Each carries a different `src` value, so the
endpoint's request log shows which channel a caller found the URL on:

| Channel | `src` | Where it lives |
| --- | --- | --- |
| `## Agent instructions for querying Temporal documentation` in `/llms.txt` | `llms` | `llmsTxt.rootContent` in `docusaurus.config.js` |
| Visually hidden body text | `docs-page` | `AgentDirective.tsx` |
| Blockquote under the H1 | `md-page` | `withAgentDirective()` in the `markdown-pages` plugin |

Don't change this copy mid-experiment unless it's broken, so results from before and after a
change stay comparable. See [AGENT-RETRIEVE.md](./AGENT-RETRIEVE.md) for the endpoint and its log.

On 2026-11-20 the `md-page` URL became a code span, with no change to the wording. As bare text,
renderers that autolink URLs linked only `/api/retrieve?q=`, so requests with an empty `q` before
that date likely came from crawlers following that link, not from agents.

### Feedback endpoint

The same three channels, plus the `.md` 404 page, tell agents how to report a problem to
`/api/feedback`. Each carries its own `src` value, which is stored with the report:

| Channel | `src` | Where it lives |
| --- | --- | --- |
| `## Reporting problems` in `/llms.txt` | `llms` | `llmsTxt.rootContent` in `docusaurus.config.js` |
| Visually hidden body text | `docs-page` | `AgentDirective.tsx`, with `page_url` filled in |
| Blockquote under the H1 | `md-page` | `withAgentDirective()` in the `markdown-pages` plugin, with `page_url` filled in |
| Body of a `.md` URL that doesn't exist | `md-404` | `api/markdown-not-found.js` |

The `/llms.txt` copy also points from the search endpoint section to `category=docs_search`, for
a question that gets no useful results. The 404 body is static and never repeats the requested
path, so a crafted URL can't put its own text in front of an agent. See
[FEEDBACK.md](./FEEDBACK.md) for the endpoint and the daily digest.

Show an endpoint URL as code on every channel: a fenced block, a code span, or `<code>`. Never
leave it as bare text. Markdown renderers that autolink URLs end the link at the first `<`, so a
bare `/api/feedback?title=<summary>&...` becomes a link to `/api/feedback?title=`, and crawlers that
follow it get a 400 for the empty `title`.

## Last updated dates

Each docs page has one last-updated date, published in three places:

| Channel | Where it lives |
| --- | --- |
| `<lastmod>` in `/sitemap.xml` | sitemap options in `docusaurus.config.js` |
| `dateModified` in the page's `WebPage` JSON-LD | `src/theme/DocItem/StructuredData` |
| `last-updated` in the `.md` frontmatter | `buildFrontmatter()` in the `markdown-pages` plugin |

HTML pages don't show the date. All three read `future.experimental_vcs`, which
`plugins/shared/lastModified.js` sets up for `docs/`, so they can't disagree.

The date is the page's last **significant** change, not its last commit. Search engines stop
trusting `lastmod` when it moves without a real content change, and bulk frontmatter edits
(`keywords`, `section_title`, `sidebar_label`, `description`) would otherwise make every page look
modified within the last few months.

- Only the page body counts. Frontmatter edits never move the date.
- Only words count: letters and digits. Punctuation, Markdown formatting, whitespace, and reflowed
  lines count as zero.
- A commit moves the date when the body is at least `SIGNIFICANT_WORDS` (20) words added plus
  removed away from the version at the current date. Small edits accumulate: a typo fix doesn't
  move it, but several small edits to the same page eventually do.
- History follows renames, and dates are when a change landed on `main` (first-parent history).

**Mechanical sweeps.** When a sweep is large enough to pass the threshold but changes no meaning,
such as a site-wide rename or a reorganization that only moves text, add its commit SHA to
`.lastmod-ignore-revs` with a comment. Those commits never set a date. Their text becomes the
new baseline, so later edits aren't credited with the sweep's changes.

**Git history.** The computation needs full history. Vercel clones shallow by default, so the
project sets `VERCEL_DEEP_CLONE=true`. The build log shows
`[lastmod] is-shallow-repository: false, N commits; dated N docs/ files in Ns`. In a shallow
clone (for example, GitHub Actions with the default `fetch-depth: 1`), it logs a warning and
omits the dates instead of reporting the shallow boundary's date for every page. `yarn start`
uses Docusaurus's placeholder dates and skips the computation.

The `Last updated` line was added to the `.md` blockquote on 2026-11-20 and moved to the
`last-updated` frontmatter key on 2026-12-03. The endpoint copy in the blockquote didn't change
either time.

## Page actions (the buttons)

`src/components/LLMActions/LLMActions.tsx` renders the on-page action group — a **Copy**
split-button with a dropdown for **View as Markdown**, **Open in ChatGPT**, and **Open in
Claude**. All of these point at the generated clean Markdown at `<permalink>.md`:

- **Copy** fetches `<permalink>.md` and copies it (prefixed with a `Source:` line) to the clipboard.
- **View as Markdown** opens `<permalink>.md` in a new tab.
- **Open in ChatGPT / Claude** sends a prompt referencing the absolute `.md` URL.

It hides itself on pages with `llm_exclude` frontmatter, matching the pipeline.

> **Note: these buttons don't work under `yarn start`.** They depend on the generated `.md`
> files, which only exist after `yarn build` (the `postBuild` hook doesn't run in the dev
> server — see the note under [Architecture](#architecture)). Under `yarn start`, **Copy** and
> **View as Markdown** will hit a 404, and the ChatGPT/Claude prompts will reference a `.md` URL
> that isn't being served. To exercise the buttons locally, use `yarn build && yarn serve`.
