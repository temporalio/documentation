# AGENTS.md

Guidance for AI coding agents working in the [Temporal documentation](https://github.com/temporalio/documentation)
repository.

## Read these first

| Topic                        | File                                                         |
| ---------------------------- | ------------------------------------------------------------ |
| Where content belongs        | [INFORMATION-ARCHITECTURE.md](./readme/INFORMATION-ARCHITECTURE.md) |
| React components in MDX      | [COMPONENTS.md](./readme/COMPONENTS.md)                             |
| Mermaid diagrams             | [MERMAID.md](./readme/MERMAID.md)                                   |
| LLM Markdown pipeline        | [MARKDOWN_PIPELINE.md](./readme/MARKDOWN_PIPELINE.md)               |
| Component → Markdown mapping | [COMPONENT_REGISTRY.md](./readme/COMPONENT_REGISTRY.md)             |
| CI jobs and scheduled jobs   | [AUTOMATIONS.md](./readme/AUTOMATIONS.md)                                  |
| AI research sources for content review | [AI-KNOWLEDGE-SOURCES.md](./readme/AI-KNOWLEDGE-SOURCES.md)       |
| Readability check tool       | [READABILITY.md](./readme/READABILITY.md)                           |
| Agent search endpoint (`/api/retrieve`) and no-auth MCP endpoint (`/api/mcp`) | [AGENT-RETRIEVE.md](./readme/AGENT-RETRIEVE.md)           |
| Recommendations endpoint (`/api/recommend`) | [RECOMMEND.md](./readme/RECOMMEND.md)                 |
| Feedback endpoint (`/api/feedback`) | [FEEDBACK.md](./readme/FEEDBACK.md)                           |
| 404 suggested pages          | [NOT-FOUND-SUGGESTIONS.md](./readme/NOT-FOUND-SUGGESTIONS.md)        |
| WebMCP tools for in-browser agents | [WEBMCP.md](./readme/WEBMCP.md)                              |
| Amplitude events and click tracking | [ANALYTICS.md](./readme/ANALYTICS.md)                        |
| A/B experiments              | [EXPERIMENTS.md](./readme/EXPERIMENTS.md)                    |
| Guide review pipeline skills | [GUIDE-PIPELINE.md](./readme/GUIDE-PIPELINE.md)              |

## Repository overview

- **Site:** Docusaurus static site for [docs.temporal.io](https://docs.temporal.io).
- **Content:** MDX files under `docs/`. URLs are served at the site root (`/workflows`), not under `/docs/`.
- **UI code:** React components in `src/components/`. Sidebar navigation is in `sidebars.js`.
- **Redirects:** Legacy URL changes go in `vercel.json` before or alongside file moves.

## Where to put content

Use [INFORMATION-ARCHITECTURE.md](./readme/INFORMATION-ARCHITECTURE.md) to choose the section.

## Style guide

Follow [STYLE.md](./readme/STYLE.md) and Vale rules in `vale/styles/`. The most common mistakes:

### Temporal terms are proper nouns

Capitalize Temporal core terms. Do not capitalize generic uses.

- Correct: "Register the Activity in the Workflow."
- Incorrect: "Register the activity in the workflow."

Vale enforces many substitutions automatically. See `vale/styles/Temporal/terms.yml`.

### Temporal Service, not Cluster

In body prose, use **Temporal Service**, not **Cluster** or **Temporal Cluster**.

- Correct: "The Worker polls the Temporal Service for tasks."
- Incorrect: "The Worker polls the Cluster for tasks."

Exceptions: **Multi-Cluster Replication**, code/config identifiers, and CLI command names.

### Determinism applies to the Workflow Definition

A [Workflow Definition](/workflow-definition) must be deterministic. Don't say "the Workflow" or "Workflow code" must be
deterministic: "Workflow code" is ambiguous with Activity code, which can be non-deterministic.

- Correct: "A Workflow Definition must be deterministic."
- Incorrect: "Workflow code must be deterministic."

"Workflow code" is fine when the sentence isn't about determinism, for example "Don't do I/O in Workflow code."
The advisory Vale rule `Temporal.DeterminismScope` flags the incorrect phrasings. See
`vale/styles/Temporal/DeterminismScope.yml`.

### Identifier abbreviation

Outside Temporal core terms, spell out "identifier." For core terms, use `ID` (not `Id` or `id`).

- Correct: "Provide an order identifier as a Workflow ID."
- Incorrect: "Provide an order Id as a Workflow Id."

In code blocks, follow each language's conventions.

### Headings

- Use **sentence case**: "How to get started with Temporal"
- Prefer **infinitive verb forms** or questions: "How to install Temporal", not "Installing Temporal"
- Develop pages: task-oriented headings ("Start a Workflow Execution")

### Writing style

Follow [STYLE.md](./readme/STYLE.md) and the [Google developer documentation style guide](https://developers.google.com/style)
for tone (conversational, second person, active voice) and structure (short paragraphs, one idea per sentence). Apply
the generated-register list in [Text tone](#3-text-tone) while drafting, not only when reviewing. In addition:

- Cut filler that adds no information: "it's worth noting that," "in order to," "simply," "easily," "just."
- Avoid vague intensifiers doing the work a specific fact should do: "powerful," "robust," "seamless," "cutting-edge,"
  "leverage" (use "use"), "unlock," "elevate," "streamline." Replace with what the thing actually does.
- Don't pad a page to look thorough. Prefer brevity over overly-verbose paragraphs.
- Do not add emojis to documentation prose and use em-dashes sparingly.
- State each fact once. When a fact belongs on several pages, explain it on one and link to it from the others. Within
  a page, don't repeat a point in the intro, a section, and a later list.
- In explanatory prose, write list items as sentences. Don't open a bullet with a bold label that isn't a sentence,
  such as "**Detection time.**", and don't introduce a list with a bare fragment like "Common causes:". Fold the setup
  into the sentence before the list instead. Reference lists, link lists, and index pages keep their established
  format.
- Use at most one hedge per claim. Write "no more than one a minute," not "no more than about one a minute." Drop
  "about" from exact numbers.
- State the concrete effect, not an abstract trade-off. Write "A shorter Heartbeat Timeout detects a failed Worker
  sooner but gives each Heartbeat less time to arrive," not "A Heartbeat Timeout weighs detection against arrival
  time."
- When you adapt source material such as a playbook or design doc, match the target page's voice, not the source's.
  Source documents often bold every lead sentence or use their own register.

### Tone pass

Before finishing a docs change that adds or rewrites prose, get a second read from an agent with no context from your
session. Writers miss these patterns in their own text.

1. Start a subagent with no conversation context. Give it the command that shows the change, such as
   `git diff origin/main...HEAD -- docs/`, or the file path if the text isn't committed. Point it at
   [Writing style](#writing-style) and [Word choice](#word-choice) above and at [Text tone](#3-text-tone) in the Code
   Review Rules, and ask it to search the rest of `docs/` for pages that already state the same facts. Ask for
   findings ordered by importance, each with the file, the quoted text, the problem in one sentence, and a rewrite.
   Tell it not to edit files or judge technical accuracy. Don't pass it your own opinion of the text.
2. Apply each finding unless it misreads the text or would change a technical claim.
3. Run `vale --config .vale-ci.ini` on the files you changed.

If you can't start a subagent, reread the whole diff yourself against the lists above before finishing.

### Word choice

Prefer common, concrete verbs and nouns.

| Prefer  | Instead of                                                |
| ------- | --------------------------------------------------------- |
| use     | utilize, leverage                                         |
| help    | facilitate                                                |
| to      | in order to                                               |
| many    | numerous, various (when you can be specific, be specific) |
| Summary | TLDR, TL;DR (Vale rule `Temporal.TLDR`)                   |

### Tense and time

Document current behavior. Don't make future promises. Tie claims to a version, release note, or release stage when that
matters.

| Prefer                                                                | Instead of                                 |
| --------------------------------------------------------------------- | ------------------------------------------ |
| Temporal Server v1.31.0 and later supports Cassandra 5.0.4 and later. | A future release will support Cassandra 5. |

## Frontmatter

Typical fields:

```yaml
---
id: page-id
title: Page title
sidebar_label: Short label
description: One sentence for SEO and previews.
tags:
  - Concepts
---
```

- Write `description` as a single clear sentence. See [Meta descriptions](#meta-descriptions) below.
- Do not change `id` or `slug` without a redirect plan.
- Match `tags` to sibling pages in the same section. Use existing tags; don't add new ones unless it's a new feature.
- A folder's `_frontmatter.yml` adds its `tags` to every page below it and can set a `section_title` that's appended to
  the page title in the browser tab. Check the folders above a page before listing tags by hand, and don't repeat tags
  or a section name the file supplies. See
  [Folder-level frontmatter defaults](./readme/CONTRIBUTING.md#folder-level-frontmatter-defaults).
- Do not add a `keywords` field. It isn't used by the site.

### Meta descriptions

The `description` field becomes the search-result snippet, so it has its own bar beyond "one sentence." It must follow
the [Style guide](#style-guide) above (terminology, filler, intensifiers, word choice, tense) and additionally:

- Target roughly 120-155 characters, with the page's most important term in the first 60.
- Complement the title; don't restate it. Search engines render the title directly above the description, so wording
  carried over from the title wastes that space. Search engines may also replace an unhelpful description with a body
  excerpt. Sharing the primary term with the title is fine — reusing the title's phrasing is not. If the title and
  description read as the same sentence twice, rewrite the description.
- Never open with a word that carries no information: "Learn," "Discover," "Explore," "Understand," "Find out," "Read
  about," "This page," or similar throat-clearing verbs. Open with the substance the reader gets.
- No keyword stuffing, and no placeholder or boilerplate text.
- Describe what this specific page covers, not the section or product in general.

## MDX and components

- Pages are `.mdx` with YAML frontmatter (see [Frontmatter](#frontmatter) above).
- Import shared components from `@site/src/components` unless a page uses a one-off import path already established
  nearby.
- Before adding a component, check [COMPONENTS.md](./readme/COMPONENTS.md) and
  [COMPONENT_REGISTRY.md](./readme/COMPONENT_REGISTRY.md).
- Reuse existing components (`Tabs`, `SdkTabs`, `CaptionedImage`, `ViewSourceCodeNotice`, etc.) instead of inventing
  inline HTML patterns.
- Interactive demos live in `src/components/elements/`. Export new public components from `src/components/index.js` when
  needed.

## URLs and navigation

Adding or moving pages usually requires:

- Updating `sidebars.js` for navigation placement
- Setting `slug: /<path>`, with no trailing slash, on a new `index.mdx` or a file named after its folder
- Adding redirects in `vercel.json` when the public URL changes
- Fixing internal links across the repo

## Code samples and Snipsync

- Prefer code extracted from CI-enabled sample repos via [Snipsync](https://github.com/temporalio/snipsync).
- Snippets are wrapped in `<!--SNIPSTART id-->` / `<!--SNIPEND-->`. Edit the **source repo** named inside the wrapper,
  then run `yarn snipsync`.
- `yarn report:snipsync-coverage` reports the share of SDK code lines that come from Snipsync. On a pull request, the
  Snipsync Coverage workflow comments when the change moves that number. Replacing a synced block with hand-written code
  lowers it. See [UTILITIES.md](./readme/UTILITIES.md#snipsync-coverage).

## Pull requests

- If the change is blocked on something outside the docs team's control (for example, an upstream PR in another repo, an
  unreleased SDK feature, or a decision pending from another team), open the PR as a **draft**, not a regular PR. Only
  mark it ready for review once the blocker clears and the docs team can actually merge it.

## Commands

Requires Node.js 24+ and Yarn.

```bash
yarn              # Install dependencies
yarn start        # Dev server at http://localhost:3000
yarn build        # Production build; catches MDX/build errors
yarn snipsync     # Refresh Snipsync code snippets
```

Reference page checks:

```bash
yarn check:metrics       # SDK metrics reference against itself; runs in CI on PRs
yarn check:metrics:sdks  # SDK metrics reference against the SDK sources; advisory, clones the SDK repos
yarn check:orphans       # docs pages Docusaurus renders but no sidebar entry links to; not yet wired into CI
yarn check:index-slugs   # docs pages whose URL ends in a slash; runs in CI on PRs
yarn check:snipsync-markers  # SNIPSTART/SNIPEND markers Snipsync would skip; runs in CI on PRs
yarn check:cloud-links   # links into cloud.temporal.io that return 404; runs weekly and on checker PRs, not docs-only PRs
yarn check:redirects     # vercel.json redirect rules that can't work as written; runs in CI on PRs
yarn lint:css            # Stylelint on src/**/*.css: invalid values, unknown properties and selectors; runs in CI on PRs that change CSS
yarn check:py-samples    # hand-written Python samples against the published SDK package; advisory
yarn check:ts-samples    # hand-written TypeScript samples against the published SDK packages; advisory
yarn check:retrieve-links # /api/retrieve results whose docs links don't return 200; advisory, see AGENT-RETRIEVE.md
yarn check:retrieve-health # /api/retrieve is up and returns custom Q&A and GitHub results, and /api/mcp and its discovery documents resolve; runs daily, see AGENT-RETRIEVE.md
yarn report:retrieve-log  # summarize the /api/retrieve request log; needs BLOB_READ_WRITE_TOKEN, see AGENT-RETRIEVE.md
yarn report:webmcp-log    # count WebMCP tool calls on docs pages; needs BLOB_READ_WRITE_TOKEN, see WEBMCP.md
yarn report:callouts      # admonition and ReleaseNoteHeader usage in docs/; --where lists every match, see UTILITIES.md
yarn generate:diagrams    # render static/diagrams SVGs from bin/diagrams/definitions; --check reports stale ones, see UTILITIES.md
yarn perf:run --label X   # Lighthouse via PageSpeed on the sample pages, saved to perf/runs; needs PSI_API_KEY, see UTILITIES.md
yarn perf:compare         # changes between two saved perf runs beyond run-to-run noise
yarn perf:field           # Chrome real-user data (CrUX) for the site and sample pages; --change DATE for before/after
```

`yarn check:metrics:sdks` reports metrics an SDK defines but the page omits. When one is deliberately left undocumented,
record it in `bin/metrics-baseline.json` rather than suppressing the check.

`yarn check:orphans` reports pages that will build and get a real URL but aren't reachable from `sidebars.js`. A page
that should stay linkable without navigation belongs in frontmatter as `unlisted: true`, not `draft: true` (draft pages
don't build in production at all, which 404s any inbound links). A page that's a known, accepted exception for now
belongs in `bin/orphan-pages-baseline.json` with a note, rather than being silently ignored. See
[UTILITIES.md](./readme/UTILITIES.md) for details.

`yarn check:index-slugs` reports pages whose URL ends in `/`, which happens to an `index.mdx` (or a file named after
its folder) that has no `slug`. Vercel redirects that URL to the same path without the slash, so the page's canonical
URL and sidebar links point at a redirect. Add the `slug` the check prints. It doesn't change the URL the page is
served at, so it needs no redirect.

`yarn check:snipsync-markers` reports a `SNIPSTART` with no `SNIPEND`, or one that closes in the other marker style
(`<!--SNIPSTART id-->` with `{/* SNIPEND */}`, or the reverse). Snipsync warns, skips the snippet, and exits 0, so the
code block stops refreshing. Open and close each snippet in the same style. Use the `<!--` style unless the page already
uses `{/* */}`.

`yarn lint:css` runs Stylelint over `src/**/*.css` with `.stylelintrc.json`, which keeps only error rules such as
invalid values (`width: 1/3`), unknown properties, and unknown type selectors, not formatting or naming. Findings that
existed when the check was added are recorded in `stylelint-suppressions.json`. Fix new findings instead of adding to
that file. After fixing a suppressed finding, run `yarn lint:css --suppress` to shrink the file.

`yarn check:redirects` reports `vercel.json` redirects that can't work as written, such as a source ending in `/` or
containing `#`, a `:param` with no `/` before it, a rule shadowed by an earlier one, or a destination the site doesn't
serve. Fix the rule. A known, accepted exception belongs in `bin/redirect-baseline.json` with a note.

`yarn check:retrieve-links [baseUrl]` asks the `/api/retrieve` endpoint 20 sample questions and reports docs links in the
results that don't return 200. Pass a preview deployment URL to check a branch. It sends one request every few seconds to
stay under the endpoint's rate limit, so a run takes about two minutes. See
[AGENT-RETRIEVE.md](./readme/AGENT-RETRIEVE.md).

`yarn check:ts-samples` and `yarn check:py-samples` type-check the TypeScript and Python code blocks that aren't
synced by Snipsync against the latest SDK release, and report classes, methods, exports, and arguments the SDK doesn't
have. The TypeScript check also reports docs links in code comments that don't resolve. Pass page paths to check only
those pages. A sample that shows an API on purpose belongs in that language's `bin/*-samples-baseline.json` with a
note.

Vale linting (style). Requires Vale 3.20+ for the nested rule directories in `vale/styles/Std`. CI runs Vale 3.32.0,
pinned in `.github/workflows/vale-ci.yml`. Match it locally (`brew upgrade vale`): earlier versions count a leading number
such as "2.3" as a correctly capitalized word, so they miss some heading errors that CI reports.

```bash
yarn lint:py                          # Example: lint Python SDK docs
vale --config .vale-ci.ini docs/      # CI-scoped rules only (what PR checks run)
vale docs/                            # Full Vale style set
```

Before finishing any docs change, run the CI-scoped command (`vale --config .vale-ci.ini docs/`) against the files you
touched and resolve every result it reports, unless it's a genuine false positive (for example, a heading that's a literal
command/metric name, or a bare URL that must stay absolute for autolinking). `.vale-ci.ini` enables only the small set
of high-confidence rules (`Temporal.Headings`, `Temporal.RelativeLinks`, `Temporal.TLDR`) that gate PRs in
`.github/workflows/vale-ci.yml` — treat that as the bar to hit.

Do not use the full Vale style set (plain `vale docs/`, no `--config`) to judge whether a change is done. It runs many
noisier suggestion-level rules that are not enforced in CI and are not a requirement for this repo.

`.vale-ci.ini` enables only the small set of high-confidence rules (`Temporal.Headings`, `Temporal.RelativeLinks`,
`Temporal.TLDR`) used as a CI gate in `.github/workflows/vale-ci.yml`. `.vale.ini` (the default config) runs the full
style set, which includes noisier suggestion-level rules not enforced in CI.

## Code Review Rules

Guidance for automated reviewers on pull requests. Review a pull request when it changes files under
`docs/`. Check the three things below, and nothing else.

Do not review:

- Dependabot pull requests, and lockfile-only changes.
- Pull requests that change no files under `docs/`.
- Pull requests opened by the `temporal-cicd` app. These regenerate content from a source of truth
  outside this repository: snipsync snippets, the CLI command reference, the Cloud permissions table,
  and SDK version chips. Nothing in them can be fixed here.
- Reverts.
- Pull requests from authors outside the `temporalio` organization, unless a maintainer asks for a
  review on the pull request.

When a pull request is out of scope, stop without commenting.

### 1. Collateral changes

The same fact usually appears on several pages, and a pull request that changes it in one place often
misses the others.

- Search the rest of `docs/` for pages that state the same fact, and name the ones that should
  probably change too. Give paths.
- When a page documents something belonging to a larger feature, check whether the parent, summary,
  and index pages for that feature need the same addition.

Name specific files. A general reminder to check other pages is not a finding.

### 2. Structural fit

- Does a new or moved page belong in the section it was put in? Use
  [INFORMATION-ARCHITECTURE.md](./readme/INFORMATION-ARCHITECTURE.md).
- Does a large part of the page cover content that belongs on another page or in another section?
- Is the page long enough to split? Aim for fewer than 10 top-level headings and fewer than 15
  headings in total.
- Do the frontmatter `tags` match the sibling pages in the same section?

### 3. Text tone

Flag the writing, never the author. Say nothing about who wrote the text or how it was produced.

Generated register:

- Long sentences carrying little information, such as "That distinction matters because ...".
- Software jargon used as casual speech: "cross-cutting", "load-bearing".
- Operational shorthand that names a technique without stating the action the reader must take. For example, replace
  "move the data out of band" with "store the data in external storage and pass a reference through Event History."
- In procedural or triage guidance, lead with the reader's action and then give the reason or constraint. For example,
  prefer "Find the Workflow ID and Run ID in Worker logs because the metric does not carry a Workflow ID" over
  describing the metric's limitation before saying what the reader should do.
- "Quietly" or similar words added to a sentence that does not need them.
- Junk drawer lists, meaning bullets collected under one heading with no shared idea holding them
  together.

Marketing register:

- Opening a page with a leading question.
- Repeated, eager mentions of paid features where they are not the subject.
- Vague intensifiers standing in for a fact. See [Writing style](#writing-style) above.

Pages under `docs/evaluate/` are allowed some marketing register. Hold reference, develop, and
production-deployment pages to a stricter line.

Before. Two rhetorical questions, then a paragraph restating the premise, and the actual capability
arrives last:

> Temporal keeps your Workflows running even when a Worker crashes. But what happens when a whole
> data center crashes? Or a region?
>
> In the cloud, outages are commonplace. An outage can bring down a whole data center, cluster,
> region, or cloud provider. To be durable in the cloud, Workflows and applications must handle
> these outages smoothly, just like Temporal handles a Worker crash.
>
> Temporal Cloud's High Availability features add extra reliability to Temporal Cloud Namespaces by
> handling cloud outages. Using asynchronous replication between multiple regions or cloud
> providers, combined with automatic outage detection and failover, High Availability keeps your
> Workflows running even during a cloud region outage.

After. Same facts, leading with what the feature does:

> Temporal Cloud High Availability uses asynchronous replication between multiple regions or cloud
> providers, with automatic outage detection and failover, to keep your Workflows running during a
> cloud region outage.

### What not to flag

- Anything CI already reports. Redirects, orphaned pages, broken links, build failures, Mermaid
  syntax, and the Vale rules in `.vale-ci.ini` all run on every pull request. See
  [AUTOMATIONS.md](./readme/AUTOMATIONS.md).
- Terminology, capitalization, and word choice. Vale owns these. Rules that Vale does not enforce
  today get added to Vale, not to this review.
- Content inside `<!--SNIPSTART-->` and `<!--SNIPEND-->` blocks. That code comes from a sample
  repository and cannot be fixed here. A snippet that disappeared, or prose that no longer matches
  the snippet it describes, is still worth flagging.
- Product behavior you cannot confirm from this repository. Ask instead of guessing.

### How to leave comments

- Anchor a finding to a line when it has one. Put the rest, such as a page in the wrong section, in
  the review body.
- One finding per comment, with the path and the fix you are suggesting.
- State the finding and the fix. Do not say whether it should block the merge.
- Group nits rather than posting each one separately, and keep them few.
