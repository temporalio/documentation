# Home page Ask AI endpoint (`/api/home-chat`)

`/api/home-chat` answers Ask AI questions for the `/home-next` prototype on the page itself, instead of in the Kapa
widget. It forwards each question to Kapa's streamed Chat API with a server-side key and streams the answer back to the
page.

It's a **prototype** for internal discussion, and it answers only on Preview deployments. The Kapa widget answers only
on domains listed in Temporal's Kapa settings, so it fails on preview URLs. A server-side call doesn't have that
restriction. In Production the endpoint returns 404, and on docs.temporal.io the page opens the widget instead. On any
other host without the endpoint, such as a Production `*.vercel.app` alias or `yarn start`, the page shows the
endpoint's error.

## Request and response

The page posts JSON to `/api/home-chat`. A question:

```json
{ "query": "How do I handle Activity failures?", "thread_id": "<optional, from an earlier answer>" }
```

`query` is required, 500 characters or fewer. `thread_id` continues an earlier conversation in Kapa's thread, so Kapa
answers the follow-up with the earlier questions in mind.

The response is `application/x-ndjson`, one event per line:

| Event     | Fields                                                                                                                                                                                                               |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sources` | `sources`: up to 6 `{ title, url, external }`. Docs URLs are site-relative and follow `vercel.json` redirects. `link_allowlist`: the `RETRIEVE_URL_ALLOWLIST` entries, which the page applies to links in the answer |
| `text`    | `text`: the next part of the answer, in Markdown                                                                                                                                                                     |
| `done`    | `thread_id` and `question_answer_id`, for a follow-up and a rating. Sent last, once the whole answer has arrived                                                                                                     |
| `error`   | `message` to show. Sent when Kapa stops with an error or the answer is cut off. Nothing follows it                                                                                                                   |

A rating:

```json
{ "question_answer_id": "<from the done event>", "reaction": "upvote" }
```

`reaction` is `upvote` or `downvote`. The response is `{ "ok": true }`.

Errors before the answer starts are JSON `{ error }`, with status 400 (bad body), 403 (another site), 404 (Production),
405, 409 (a thread Kapa won't continue), 429 (Kapa's rate limit), 500 (not configured), 502, or 504.

## Sources and links

Kapa's sources can include private ones, such as Slack. The endpoint returns only `https` sources whose URL is covered
by `RETRIEVE_URL_ALLOWLIST`, the same rule `/api/retrieve` uses. Custom Q&A answers have no URL and aren't listed.

The page applies the same allowlist to links inside the answer text. Docs links stay on the deployment, links to other
allowlisted sites open in a new tab, and every other link shows as plain text. Images in an answer aren't shown. The
answer's words aren't filtered: they're what the Kapa widget would show for the same question.

Kapa's error reasons are logged, not sent to the page.

## Code

| File                      | What it does                                                                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `api/home-chat.js`        | The Vercel Function: guards, the Kapa calls, streaming, logging                                                                    |
| `api/_home-chat-lib.js`   | Body checks, the same-origin check, Kapa stream parsing, and source filtering, with no I/O. Tested in `api/_home-chat-lib.test.js` |
| `api/_home-chat.test.js`  | Tests for the function, with Kapa stubbed                                                                                          |
| `src/utils/homeChat.js`   | The page's side: posts a question, reads the events, and decides which answer links open. Tested in `src/utils/homeChat.test.mjs`  |
| `src/pages/home-next.tsx` | The answer panel: the streamed answer, sources, follow-ups, and ratings                                                            |

`vercel.json` gives the function 60 seconds, since long answers take Kapa more than 10. The function gives up on Kapa
after 55 seconds and ends the answer with an error.

## Configuration

These are Vercel project environment variables. Set `KAPA_INTEGRATION_ID_HOME` for **Preview** only. The others are
already set for Production and Preview for `/api/retrieve`; leave them as they are.

| Variable                                                                         | Value                                                                                                                                                                |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `KAPA_INTEGRATION_ID_HOME`                                                       | A Kapa HTTP API integration for this prototype, such as `docs-home-prototype`, so its conversations show apart from the widget and `/api/retrieve` in Kapa analytics |
| `KAPA_API_KEY`, `KAPA_PROJECT_ID`, `RETRIEVE_URL_ALLOWLIST`, `RETRIEVE_LOG_SALT` | Shared with `/api/retrieve`. See [AGENT-RETRIEVE.md](./AGENT-RETRIEVE.md#configuration)                                                                              |

Until all of them are set, the function returns 500 and the page shows the error.

## Limits and cost

Every question, follow-up, and rating counts against the same Kapa key as `/api/retrieve`, `/api/mcp`, `/api/recommend`,
and the daily health check. Kapa's [Chat API guide](https://docs.kapa.ai/integrations/chat-api) gives the default limit
as 20 requests a minute per team. During a busy demo, this endpoint and the others that share the key can return 429.

The widget verifies readers with reCAPTCHA. This endpoint checks only that the request's `Origin` matches the site,
which keeps other web pages from using it through their visitors' browsers but doesn't stop a script. Preview URLs are
public, so add a Vercel Firewall rate-limit rule for `/api/home-chat` in the Vercel dashboard, and record its threshold
and action here. Before this runs in Production, add CAPTCHA verification and ask Kapa to raise the rate limit.

## Known gaps

Answers render with `react-markdown` and no plugins, so tables in an answer show as plain text and raw HTML isn't
rendered.

The rating request's `user_identifier` field follows Kapa's older Feedback API and hasn't been tested against the
current one. If Kapa rejects it, the rating isn't saved, the page says so, and the runtime log shows Kapa's status and
message.

## Request log

Each request writes one JSON line (`"event":"home-chat"`) to the runtime logs. Nothing is written to Blob storage.

| Field             | Meaning                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| `ts`              | Request time (ISO 8601)                                                                                          |
| `kind`            | `ask`, `followup`, or `feedback`                                                                                 |
| `q`               | The question, or null for a rating                                                                               |
| `reaction`        | `upvote` or `downvote` for a rating, otherwise null                                                              |
| `status`          | The status sent to the page                                                                                      |
| `upstream_status` | Kapa's status, or null when Kapa wasn't called                                                                   |
| `outcome`         | For an answer: `done`, `error`, `cut-off`, or `reader-left` (the reader closed the page or asked something else) |
| `source_count`    | Sources sent after filtering                                                                                     |
| `answer_chars`    | Length of the answer text sent                                                                                   |
| `ip_hash`         | First 16 hex characters of SHA-256 of `RETRIEVE_LOG_SALT` and the IP. Raw IPs aren't logged                      |
| `deployment`      | `VERCEL_ENV`                                                                                                     |
| `latency_ms`      | Time to the end of the response                                                                                  |

## Retention and privacy

The runtime logs hold the questions people ask on preview deployments, with hashed IPs. Vercel deletes runtime logs on
its own schedule. Kapa receives each question with a hashed user ID, never the IP, and Kapa's retention applies. Duncan
Mackenzie owns the prototype and its Kapa integration. When the prototype ends, delete the integration's conversations
in Kapa if they shouldn't stay in Kapa analytics.

## Measure it against the widget

The prototype gets internal traffic only, so it can't show a before and after. If inline answers move toward Production,
run them as an A/B test against the widget.

The baseline is the widget integration in Kapa analytics, with its questions, follow-ups per thread, upvote and downvote
rate, and uncertain answers, plus `Docs Ask AI Opened` in Amplitude. The variant has the same Kapa metrics for
`KAPA_INTEGRATION_ID_HOME`, plus `Docs Home Answer Requested`, `Finished`, `Source Clicked`, and `Rated` in Amplitude.
See [ANALYTICS.md](./ANALYTICS.md#other-events).

To compare them, add an experiment variant property to `Docs Ask AI Opened` and `Docs Home Answer Requested`. Then
compare questions per home page view, follow-ups per thread, rating rate, and source clicks per answer by variant.
Widget opens and inline questions aren't the same action, so use questions asked, from Kapa analytics, as the common
count.
