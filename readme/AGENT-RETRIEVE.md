# Agent search endpoint (`/api/retrieve`)

`https://docs.temporal.io/api/retrieve` is a public, no-auth search endpoint for AI agents. It forwards a question to
Kapa's Retrieval API with a server-side key and returns the matching passages from the docs.

It's an **experiment**. The question is whether agents find and use a search URL that's advertised only where agents
read (`llms.txt`, hidden page text, and the per-page `.md` files), and which of those surfaces they find it through.
Agents that can complete an MCP OAuth flow can use the [Temporal Docs MCP Server](https://temporal.mcp.kapa.ai)
instead. This endpoint is for the ones that can't.

## Request and response

```
GET https://docs.temporal.io/api/retrieve?q=<question>&jtb=<job-to-be-done>&src=<surface>&agent=<agent-name>
```

| Parameter | Required | Limit | Purpose |
| --- | --- | --- | --- |
| `q` | Yes | 500 characters (400 if longer) | The question sent to Kapa |
| `jtb` | No | 300 characters (cut) | What the user is trying to do, logged only |
| `src` | No | 32 characters (cut) | Which surface the agent found the URL on, logged only |
| `agent` | No | 64 characters (cut) | The calling agent's name, logged only |

The `src` values used in the advertised copy are `llms`, `docs-page`, and `md-page`. `bin/check-retrieve-links.js` sends
`link-check`. Any other value is logged as sent.

The response is a JSON array, most relevant first:

```json
[
  {
    "content": "…",
    "source_url": "https://docs.temporal.io/develop/python/workflows/versioning.md",
    "page_url": "https://docs.temporal.io/develop/python/workflows/versioning#patching"
  }
]
```

For docs results, `source_url` is the page's raw Markdown and `page_url` is the HTML page to cite. The function follows
`vercel.json` redirects first, so a page Kapa indexed under an old URL points at its current location. The anchor is
kept on `page_url` only, because the `.md` has no anchor targets. Results from other allowed sources
(SDK references, release notes, the blog) come back with both fields set to Kapa's original URL.

Custom Q&A answers, which are written in the Kapa dashboard, have no page. Kapa returns them with an empty
`source_url`, and the endpoint passes them through with `source_url` and `page_url` both set to `""`. To give an
agent something to cite, end each custom answer with a link to the docs page it summarizes.

Errors are JSON `{ error }`. A 400 or 405 also includes a `usage` string. A result that Kapa returns without a string `content` or `source_url` is dropped and counted in `dropped_count`.

## Code

| File | What it does |
| --- | --- |
| `api/retrieve.js` | The Vercel Function: validation, the Kapa call, logging |
| `api/_retrieve-lib.js` | Parameter parsing and URL rewriting, with no I/O. Tested in `api/_retrieve-lib.test.js` |
| `bin/check-retrieve-links.js` | `yarn check:retrieve-links [baseUrl]`: asks 20 sample questions and checks that every docs `source_url` returns 200 |
| `bin/check-retrieve-health.js` | `yarn check:retrieve-health [baseUrl]`: the daily health check. See [Health check](#health-check) |
| `bin/report-retrieve-log.js` | `yarn report:retrieve-log`: summarizes the request log as Markdown. See [Summarize the log](#summarize-the-log) |

`middleware.js` excludes `api/` from Markdown content negotiation. Without that, an agent that sends
`Accept: text/markdown` would be rewritten to `/api/retrieve.md` and get a 404.

## Configuration

These are Vercel project environment variables, set for Production and Preview:

| Variable | Value |
| --- | --- |
| `KAPA_API_KEY` | The `docs-agent-retrieve-experiment` key. It's separate from the widget and MCP keys, so it can be rotated alone |
| `KAPA_PROJECT_ID` | The production Kapa project |
| `KAPA_INTEGRATION_ID` | The `docs-agent-retrieve-experiment` HTTP API integration, which keeps this traffic separate in Kapa analytics |
| `RETRIEVE_URL_ALLOWLIST` | **Required.** Comma-separated `host` or `host/path-prefix` entries. Results whose URL isn't covered are dropped before the response is built, except custom Q&A answers, which have no URL. A prefix matches whole path segments, so `github.com/temporalio/sdk-go/releases` covers `/releases/tag/v1.30.0` but not the private `github.com/temporalio/edu-*` course repos. When it's unset the endpoint returns 500 instead of searching, so a missing variable can't expose results from private sources |
| `RETRIEVE_LOG_SALT` | **Required.** A random string used to hash caller IPs in the log and the user ID sent to Kapa. When it's unset the endpoint returns 500, so no request is logged without a hash. Changing it gives every caller a new ID, which resets the user counts in Kapa |
| `BLOB_READ_WRITE_TOKEN` | Added by Vercel when the private Blob store is connected to the project |

To revoke access, rotate or delete the key in Kapa and update `KAPA_API_KEY`. The endpoint then returns 502 until a
valid key is set.

The endpoint sends Kapa no source filter, and `RETRIEVE_URL_ALLOWLIST` does all the filtering. Don't add one back:

- A source group filter always includes every source in Kapa's Global group, which here is all of them.
- `source_ids_include` rejects the whole request with a 400 when any ID in it no longer exists. From 2026-10-30
  09:00 UTC, a deleted Java API reference source made every request return 502 until the ID was removed. Kapa ignored
  the field for filtering until then and has applied it since, so the endpoint's results changed with no deploy on
  our side, too.

A 502 that starts when nothing was deployed most likely comes from a change on the Kapa side. The runtime log line
`retrieve: Kapa returned <status>: <body>` gives Kapa's reason.

## Users in Kapa analytics

Each request tells Kapa who's calling, so the integration's user count in Kapa reflects distinct callers instead of
showing one user:

| Field | Value |
| --- | --- |
| `user.unique_client_id` | The first 32 hex characters of SHA-256 of the salt, the caller's IP, and the normalized `agent`. It uses a different prefix from the log's `ip_hash`, so the two don't match. Not sent when the request has no IP |
| `mcp_client_meta.name` | The normalized `agent`, such as `claude-code` or `cursor`, so Kapa can break the traffic down by agent. Not sent when `agent` is missing or a placeholder |

Requests with a test `src` (`manual-test`, `link-check`, `healthcheck`) all send the user ID `internal-check` and the
`src` as the agent name, since the health check sends a new `agent` on every run.

Read Kapa's user count as distinct callers, not people. Hosted agents that fetch from a provider's servers share a few
IPs, so many people count as a few users. People behind one corporate network merge the same way, and a caller whose
IP changes counts more than once. A cache hit never reaches Kapa, so it isn't counted either.

## Health check

The `Retrieve health check` workflow (`.github/workflows/check-retrieve-health.yml`) runs `bin/check-retrieve-health.js`
against production daily at 14:00 UTC and on demand. A failed run posts to Slack through
`notify-automation-failures.yml`. It asks two fixed questions and two freshness questions, so each run spends four
Kapa queries:

| Question | Fails when |
| --- | --- |
| free credits temporal cloud | The response isn't 200, has fewer than 5 results, or has no custom Q&A answer |
| rust sdk workflow determinism | The response isn't 200, has fewer than 5 results, or has no file from a `github.com/temporalio` repository |
| Title of the newest temporal.io blog post at least 3 days old | No result is that post |
| Title of the newest docs page at least 3 days old | No result is that page |

Changes on the Kapa side have broken the endpoint with no deploy here, which no pull request check sees. On
2026-10-30 every request returned 502, and once that was fixed, results came only from web crawl sources. The check
catches both.

The freshness questions catch a Kapa web crawl source that has stopped ingesting new pages. From 2026-03-03 to
2026-11-20, a temporal.io redesign removed the element the blog source's selectors required, so every daily refresh
accepted 0 pages and Kapa kept serving its March snapshot. Kapa held each refresh for review, which shows only as a
"Needs review" badge in the dashboard, with no email or Slack alert. The fixed questions passed the whole time. A
freshness failure usually means one of these:

- The site markup changed and the source's selectors no longer match, so each refresh accepts 0 pages.
- A refresh is waiting in Kapa's review queue.

Open the source named in the failure in the Kapa dashboard, and look for the "Needs review" badge or a recent refresh
that accepted 0 pages. Kapa's `ingested_at` field doesn't help: it shows the same date for every web crawl source,
healthy or not.

How the page is picked:

- **Blog.** The newest `temporal.io/blog/<slug>` post in `https://temporal.io/sitemap.xml`, by the JSON-LD
  `datePublished` on the post. The question is its `<title>` without ` | Temporal`. It skips posts matching
  `BLOG_EXCLUDES` in the script, which mirrors the recurring patterns in the Kapa source's `urls_exclude` list, such as
  the Durable Digest newsletters. When a newly published post goes on that list, add it to `BLOG_EXCLUDES` too, or the
  check picks a post Kapa never ingests and fails.
- **Docs.** The docs sitemap has no `<lastmod>`, so the script reads git history for the newest page added under
  `docs/`. It skips index pages, unlisted and draft pages, pages missing from the live sitemap, and pages whose title
  another page shares, such as one per SDK. The question is the frontmatter `title`. The workflow checks out full
  history for this, without old file contents (`fetch-depth: 0`, `filter: blob:none`).

Three days gives Kapa's daily refresh at least two chances to pick the page up. A result counts when its `source_url`
or `page_url`, without the heading anchor or `.md` suffix, is the page.

Its requests carry `src=healthcheck`, which the log report leaves out, and an `agent` value unique to the run, so the
CDN can't answer them from cache. If the custom Q&A pricing answer is retired, or the Rust SDK leaves the allowlist on
purpose, change the question in the script rather than letting the check fail.

## Limits and cost

Every call that reaches Kapa counts against the Kapa team limits for the one key, and there's no per-caller identity to
limit on. Three things bound the cost:

- **Vercel Firewall rate limit.** A rule on `/api/retrieve` caps calls per IP. It's set in the Vercel dashboard, not in
  this repository, so record the current threshold and action here when you change it. The function has no rate limit
  of its own.
- **CDN cache.** A 200 response carries `Cache-Control: public, s-maxage=300, stale-while-revalidate=60`, so the same
  URL isn't sent to Kapa again for five minutes. Errors are `no-store`. A cache hit never reaches the function, so it
  isn't logged: the log counts distinct questions per window, not every call.
- **No CORS headers.** Browsers on other sites can't read the response, so a web page can't spend the quota through its
  visitors. Agents call from a server or a tool and don't need them.

The function's `maxDuration` is 15 seconds in `vercel.json`, longer than the 10-second Kapa timeout. A timeout while
connecting or while reading Kapa's response returns 504.

Each logged request writes one small Blob, so a burst of distinct questions creates that many objects. The names start
with the date, so a day's records can be listed or deleted with `--prefix retrieve-log/YYYY-MM-DD/`.

## Retention and privacy

The log holds free-text questions, user agents, countries, and hashed IPs from the public, in the Blob store and in the
runtime logs. Kapa receives each question with a hashed user ID and the agent name, never the IP, and Kapa's retention
applies to them. Delete `retrieve-log/` within 30 days of the experiment ending, and don't copy records out of the store
except as aggregate counts. Duncan Mackenzie owns the store and the deletion. Whoever owns the docs privacy policy must
confirm that it covers this log before a follow-up change advertises the endpoint.

## Request log

Each request writes one record to the private Blob store at `retrieve-log/YYYY-MM-DD/<timestamp>-<random>.json`, and the
same record as one JSON line (`"event":"retrieve"`) to the runtime logs. The Blob write happens after the response is
sent, and a failed write never fails the request.

| Field | Meaning |
| --- | --- |
| `ts` | Request time (ISO 8601) |
| `q`, `jtb`, `src`, `agent` | The parameters as parsed |
| `ua` | `User-Agent` header |
| `country` | `x-vercel-ip-country` |
| `ip_hash` | First 16 hex characters of SHA-256 of the salt and IP. Raw IPs aren't stored |
| `deployment` | `production`, `preview`, or `development` |
| `fetched_count` | Results Kapa returned |
| `dropped_count` | Results Kapa returned that were malformed or that `RETRIEVE_URL_ALLOWLIST` dropped |
| `dropped_sources` | Results the allowlist dropped, counted by source: the host, or `github.com/<owner>/<repo>` for GitHub. For example, `{ "community.temporal.io": 4 }`. Malformed results aren't included. Records written before 2026-11-06 don't have it |
| `status`, `upstream_status` | Status returned to the caller, and Kapa's status |
| `result_count` | Number of results returned. Kapa returns at most 15 and the endpoint doesn't ask for more, because Kapa's Retrieval endpoint rejects a `top_k` above 15, so the allowlist can shrink an answer. `0` with `dropped_count` at `0` points at a content gap. `0` with `fetched_count` above `0` means every hit was outside the allowlist |
| `latency_ms` | Time spent in the function |
| `top_pages` | `page_url` of the first three results |

Records written before 2026-11-02 also carry `source_ids_sent`, the number of source IDs sent to Kapa. New records
don't have it.

The log holds free-text questions from the public. The advertised copy asks agents not to send personal data, but
treat the store as sensitive anyway, and delete it when the experiment is over.

To look at individual records, use the Storage tab in the Vercel dashboard, or run
`vercel blob list --prefix retrieve-log/` from a linked checkout.

## Summarize the log

`yarn report:retrieve-log` reads the records for a date range straight from the Blob store, aggregates them in memory,
and prints a Markdown report. It writes no records to disk, in line with [Retention and privacy](#retention-and-privacy).

1. Copy the store's read-write token from the `docs-agent-retrieve-log` store in the Vercel Storage tab.
1. Run the report with the token in the environment:

   ```bash
   BLOB_READ_WRITE_TOKEN=<token> yarn -s report:retrieve-log --since 2026-10-24 > retrieve-report.md
   ```

Don't commit the report: it contains question text from the public.

| Option | Default | Effect |
| --- | --- | --- |
| `--since YYYY-MM-DD` | 14 days before `--until` | First day to include, in UTC |
| `--until YYYY-MM-DD` | Today | Last day to include, in UTC |
| `--include-preview` | Off | Also count preview and development deployments |
| `--include-tests` | Off | Also count `src=manual-test`, `src=link-check`, and `src=healthcheck` |
| `--automation REGEX` | None | Also treat callers whose `agent` or user agent matches `REGEX` as automated tools. Repeatable |
| `--hide-text` | Off | Leave out question text and `jtb` values, for a report that's only counts |
| `--top N` | 15 | Rows per table |

The surfaces went live on 2026-10-23, and that day's records include our own launch checks, so start readouts at
2026-10-24.

The report has a section for each experiment question:

- **Discovery:** calls per day and per `src`.
- **Who:** calls per `agent`, after merging case, spacing, and version suffixes (`Claude Code`, `claude_code`, and
  `cursor/0.42` become `claude-code` and `cursor`), and per user agent family. A user agent names the HTTP client, not
  the agent, so a third table lists the `agent` values sent with each user agent family. It shows which agents call
  through `curl`, a script, or a browser-style string. A copied `<your-name>` shows as
  `(placeholder)`. Calls from tools that audit how agent-ready the site is, such as an `agent` or user agent containing
  `audit`, `argus`, `inspector`, or `quality-review`, are listed separately, so the agent tables reflect agents doing
  work for a person. Add patterns with `--automation`.
- **What:** how many calls asked a question and how many sent search keywords, how often the `/llms.txt` example
  question was sent word for word, questions per topic, and the most common questions.
- **Gaps:** Kapa returns results for almost any question, so a gap shows up as an answer left thin after the
  allowlist. The section shows how many results each answered call got, the share of Kapa's results the allowlist
  dropped, which sources those dropped results came from, and the low-yield questions (two or fewer results) with
  their dropped share and the source dropped most for each. A high dropped share means other sources outranked the
  docs for that question.
- **Intent:** how often `jtb` is filled in, and a sample of values.
- **Health:** status codes, why requests got a 400 (missing `q` or `q` over the length limit), how many sent a
  placeholder such as `<question>` as the question, and p50 and p95 latency for 200s.
- **Noise:** distinct callers by IP hash, the busiest callers as counts only, and calls with neither `src` nor `agent`.

The log can't show CDN cache hits, so a question repeated within five minutes counts once. It also can't show whether
an agent went on to fetch the returned links. Cross-check the totals against Kapa analytics for the
`docs-agent-retrieve-experiment` integration, which should be slightly lower because a 400 never reaches Kapa.
