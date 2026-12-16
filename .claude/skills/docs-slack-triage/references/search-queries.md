# Search queries and noise patterns

Run every query below with `slack_search_public_and_private`, `channel_types` left at the default (public, private,
group DMs, and DMs), `include_bots: false`, `response_format: "concise"`, `sort: "timestamp"`, and `after` set to the
run's start time as a Unix timestamp. Page through each with `cursor` until results are older than the window or 5
pages have been read. Slack search ANDs keywords, so each row is a separate call.

## Queries

| Keywords | Natural-language query | Why |
| --- | --- | --- |
| `docs.temporal.io` | Someone says the Temporal docs are wrong, outdated, missing, or confusing | Most reports link the page. Highest volume and most noise. |
| `docs` | The documentation is wrong or doesn't match the code | Reports that name "the docs" without a link. |
| `"the docs say"` | | Mismatch reports. |
| `"docs are"` | The docs are wrong, outdated, or unclear | "the docs are outdated", "docs are misleading". |
| `"not documented"` | | Gaps. |
| `"in the docs"` | Something is missing from the docs | "I don't see X in the docs". |
| `documentation` | The documentation is wrong, outdated, or missing something | Same as `docs`, longer spelling. |
| `"docs AI"` | The docs AI assistant gave a wrong answer | Kapa answers built on wrong pages, as in the first labeled example below. |
| `"temporal doc"` | | Another common spelling. |
| `screenshot` `docs` | A screenshot in the docs is outdated | Stale UI images. |

Also read every top-level message in `#topic-documentation` posted in the window (`filters: in:#topic-documentation`,
no keywords).

If a query returns 0 results, don't broaden it. The window is short, and an empty result is normal.

## Collapse to threads

A hit is a message. Turn each into its thread: the parent's channel ID and `ts`. A reply's permalink carries
`thread_ts`; use that as the parent. A top-level message with no replies is its own thread. Deduplicate by
`<channel ID>-<parent ts>`, which is also the queue document ID.

## Noise: drop at the relevance step

Drop these at the relevance step:

- The message only shares a docs link as an answer or reference ("here's the guide: …", "see docs.temporal.io/…").
- Announcements that docs shipped, docs metrics reports, and docs-site performance or analytics threads.
- Product bugs, feature requests, or support questions where nobody says the docs are wrong or missing something.
  "X doesn't work" is a product report. "The docs say X works, but it doesn't" is a docs report.
- Other sites: learn.temporal.io, temporal.io marketing pages, the blog, pkg.go.dev, javadoc, the Python, TypeScript,
  .NET, or Ruby API references, and GitHub READMEs. Name the owning site in the reason.
- Customer-specific configuration help that quotes docs correctly.

When unsure, keep the thread. The validity step is where a weak report gets rejected with evidence.

## Labeled examples

Use these to calibrate the relevance and engagement steps. Run them with the skill's single-thread mode after changing
this file.

| Thread | Expected status | Why |
| --- | --- | --- |
| `C01RN061UMR` / `1796056671.320119`: Updates racing Continue-As-New; two pages say the server rejects the Workflow Task with `Unhandled Update`, the server check is commented out, and an SME confirms. | `docs-engaged` | Duncan replied and linked PR #5837. If Duncan weren't on the roster, it would be `claimed` by that PR. With no PR either, it would be `real` at high confidence for `handling-messages.mdx` and `workflow-task-errors.mdx`, then `proposed`, because the same fact is on the SDK message-passing pages and the sweep goes past 3 files. |
| `C02NFDE9C94` / `1794934273.555239`: in a UI thread, a reply says `NOT_STARTS_WITH` isn't listed as a supported operator on `/list-filter`. | `real` | The thread links PR #5746, which merged and added the prefix `NOT` form but not the `NOT STARTS_WITH` and `NOT IN` operators the server accepts. A merged PR isn't a claim, so the validity step runs on what's left: one prose file at high confidence, a draft-PR candidate. |
| `C01H1G7J98F` / `1795025902.034049`: very old Cloud UI screenshots on `/evaluate/cloud/limits`. | `docs-engaged` | Duncan replied. Without that reply it would be `claimed` by issue #5817, which lists both images. |
| #topic-documentation, 2026-11-23: GTM tags slowing docs pages. | `docs-engaged` | A docs-site performance thread started by the docs team. |
| #topic-documentation, 2026-11-09: October docs performance report. | `out-of-scope` | A report, not a docs issue. |
