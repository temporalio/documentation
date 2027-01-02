# Design-pattern live runner

The live runner runs a design-pattern sample on demand in a Vercel Sandbox. It
streams the Worker and starter output back to the page and links to that run's
own Temporal UI. The API is in `api/pattern-runner/`. The page component isn't
built yet.

## How a run works

1. The sample repo, `temporalio/documentation-sdk-code-examples`, builds a sandbox
   with its design-pattern samples installed. Then it runs each `runner.json`
   manifest inside a copy of that sandbox with the network blocked. When every
   manifest passes on `main`, it tags the sandbox `pattern-base: <language>`. See
   that repo's `build-pattern-sandboxes.yml`.
2. `POST /api/pattern-runner/launch` forks the newest `pattern-base` sandbox for
   the language. The fork has no network, isn't persistent, exposes only the
   Temporal UI port (8233), and stops after five minutes. Then the launch endpoint
   starts the run script (`LIVE_SCRIPT` in `api/_pattern-runner-lib.js`) in the
   fork. Every sample-specific command in that script comes from the manifest.
3. `GET /api/pattern-runner/stream` streams the run's output as server-sent events
   until the Workflow finishes.
4. The dev server and Worker keep running so the Temporal UI link works. The
   sandbox stops on `POST /api/pattern-runner/stop` or when its five minutes are
   up.

## Endpoints

| Endpoint | What it does |
| --- | --- |
| `GET /api/pattern-runner/status` | `{ enabled, patterns }`. The page hides the Run button when `enabled` is false. Cached for 15 seconds. |
| `POST /api/pattern-runner/launch` | Body `{ "pattern": "saga", "language": "typescript" }`. Returns `201` with `uiUrl` and `expiresAt`, and sets the `pattern_runner` cookie. |
| `GET /api/pattern-runner/stream` | Server-sent events: `log` for each output line, `result` with `{ status, expected, workflowId }`, then `end`. |
| `POST /api/pattern-runner/stop` | Stops and deletes the visitor's sandbox. Always returns `204`. |

The `pattern_runner` cookie holds a signed token naming the visitor's sandbox. The
stream and stop endpoints act only on that sandbox. A new launch stops the
visitor's previous run.

## Turn it on or off

The runner is off unless the Global Config store `docs-pattern-runner` turns it
on. The store is connected to the project as `GLOBAL_CONFIG`. Edit its
`patternRunner` item in the Vercel dashboard. The change applies within about 15
seconds, with no redeploy:

```json
{ "enabled": false, "preview": true }
```

- `enabled` controls production.
- `preview` controls preview deployments and local development.
- Only the value `true` turns it on. If the store, the item, or Redis can't be
  read, the runner stays off.
- When the Redis key `pattern-runner:budget-exceeded` is set, the runner is off
  in every environment. Delete the key to clear it.

## Limits and abuse checks

The launch endpoint checks each request in this order and refuses at the first
failure. No sandbox exists until every check passes.

| Check | Limit | Response |
| --- | --- | --- |
| Origin | Browser requests must come from the same host | `403` |
| Allowlist | `PATTERNS` in `api/_pattern-runner-lib.js` | `400` |
| Kill switch | See [Turn it on or off](#turn-it-on-or-off) | `503` |
| BotID | Production only; the client sends the header from `src/client/botid.ts` | `403` |
| Daily quota | 20 launches per visitor (salted IP hash) per UTC day | `429` |
| Daily budget | 500 launches per UTC day, across all visitors and environments | `503` |
| Concurrency cap | 5 sandboxes at once, across all environments | `503` |

The daily budget and the concurrency cap limit spend. At the cost of a run nobody
stops, 500 launches are $4.75 a day, and at most 5 sandboxes exist at once, each
for at most five minutes. A launch refused by the quota or the budget doesn't
count against the budget. Redis stores each run's slot until its sandbox is sure to have
stopped. If a visitor never calls stop, the slot frees itself when that time
passes.

The Vercel Firewall rule "Rate limit /api/pattern-runner/launch" runs before
all of these. It counts `POST` requests to the launch endpoint per IP address
and TLS fingerprint (JA4) and allows 3 in a fixed 10-minute window. It's in Log
mode: it records requests over the limit in the Firewall dashboard without
blocking them. After reviewing real traffic, change its rate-limit action to
`rate_limit` to return `429`. The rule is Firewall configuration, not code, so
edit it in the dashboard under the project's Firewall settings.

## Cost

Measured on a preview on 2027-01-01 with the saga sample in TypeScript, priced
at Vercel's list prices for iad1: Sandbox Active CPU $0.128 an hour, Sandbox
Provisioned Memory $0.0212 a GB-hour in one-minute increments, and Sandbox
Creations $0.60 a million. A run's sandbox has 2 vCPUs and 4 GB of memory.

| Run | Sandbox up | Active CPU | Cost |
| --- | --- | --- | --- |
| Visitor stops it when the result arrives | 11 to 13 s | 19 to 20 s | $0.0021 |
| Visitor spends a minute in the Temporal UI, then stops it | 72 s | 21 s | $0.0036 |
| Visitor leaves; the sandbox times out | 300 s | 28 s | $0.0095 |

Memory is most of the cost, because it's billed for every minute the sandbox is
up, including the time the Temporal UI sits idle. Network transfer is under
25 KB a run. The four Vercel Functions add under $0.0002 a run, and Redis adds
less than that. If the project uses BotID Deep Analysis, each production
launch adds one check.

Each visitor can spend at most 20 times the last row a day, $0.19. A client
that launches and stops in a loop from many addresses costs $0.0016 a launch,
and the concurrency cap alone doesn't limit that rate.

To see a run's CPU time and transfer, list the sandbox's sessions: the
`sandbox_stopped` log has the sandbox name. Sessions stay listed after the
sandbox is deleted.

## Monitoring

`api/pattern-runner/monitor.mjs` runs on two Vercel Schedules, declared under
`schedules` in `vercel.json`. It's a private function: only Vercel's scheduler can
call it. Production schedules are active after the first production deployment.
Preview schedules start inactive; turn one on for a branch with
`vercel schedules enable <name> --git-branch <branch>`.

- `pattern-runner-monitor` runs every 15 minutes. It deletes stopped run
  sandboxes in every environment, and stops any that ran past their timeout.
  Then it checks the current and previous hour's counters and sends an alert
  when one crosses `ALERT_THRESHOLDS` in `api/_pattern-runner-lib.js`. While the
  runner is on, it also alerts when a language has no `pattern-base` sandbox.
- `pattern-runner-probe` runs at 15:00 UTC every day. While the runner is on, it
  runs each allowlisted pattern the way a visitor would and alerts if the run
  doesn't end with the manifest's expected status.

| Alert | When |
| --- | --- |
| `mismatch` | A run in the hour ended with an unexpected Workflow status |
| `errors` | 3 or more launches in the hour failed on our side |
| `launches` | 100 or more launches in the hour |
| `refusals` | 50 or more launches in the hour refused by the quota, budget, cap, or BotID |
| `budget` | The daily budget is used up, once a day |
| `no_base:<language>` | No `pattern-base` sandbox for a language |
| `probe:<pattern>:<language>` | The daily test run failed |

Each alert goes out once per hour, or once per day for `budget` and the test
run. Alerts are logged as `alert` events and posted to Slack when
`PATTERN_RUNNER_SLACK_WEBHOOK` is set. Every launch, refusal, result, and stop
also adds to hourly and daily counters in Redis, kept for three days under
`pattern-runner:<environment>:stats:*`.

## Configuration

| Variable | Source |
| --- | --- |
| `GLOBAL_CONFIG` | The `docs-pattern-runner` Global Config store |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | The `docs-sandbox` Upstash Redis store |
| `PATTERN_RUNNER_SECRET` | A random secret that signs the run cookie and salts the IP hash |
| `PATTERN_RUNNER_SLACK_WEBHOOK` | Optional. A Slack incoming webhook for alerts. Without it, alerts are only logged. |
| `VERCEL_OIDC_TOKEN` | Set by Vercel. The Sandbox SDK uses it to create and stop sandboxes in this project. |

## Logs

Each endpoint writes one JSON line per event with `"event": "pattern_runner"`. To
find them, filter the runtime logs on `pattern_runner`.

| `type` | Fields |
| --- | --- |
| `launch_denied` | `reason`: `origin`, `input`, `kill_switch`, `budget`, `config_error`, `bot`, `bot_error`, `quota`, `daily_budget`, `cap`, `no_base`, `sandbox_error`, or `internal_error` |
| `sandbox_created` | `pattern`, `language`, `run`, `sandbox`, `base`, `commit`, `visitor`, `ms` (time to start) |
| `run_completed` | `run`, `status`, `expected`, `ms`. Logged only while someone is streaming the run. |
| `sandbox_stopped` | `run`, `sandbox`, `why`: `visitor`, `replaced`, or `orphan`, and the session's `egressBytes` and `ingressBytes` when this call stopped it |
| `monitor` | `deleted`, `orphans`, `seen`, `enabled`, `alerts`, `ms` |
| `probe` | `pattern`, `language`, `run`, `ok`, `status`, `expected`, `error`, `ms` |
| `probe_skipped` | `reason`: the kill switch's reason, or `cap` |
| `alert` | `kind`, `window`, `text` |

To see the runner's sandboxes, open the project's Observability > Sandboxes page
in the Vercel dashboard. Each run's sandbox is named `pattern-run-<run>` and
tagged `app: pattern-runner`.

## Test on a preview

1. Set `preview` to `true` in the Global Config item.
2. Run the following commands, replacing `$PREVIEW` with the preview URL. The launch
   endpoint runs BotID only in production.

   ```bash
   curl -s "$PREVIEW/api/pattern-runner/status"
   curl -si -c jar -H 'Content-Type: application/json' \
     -d '{"pattern":"saga","language":"typescript"}' "$PREVIEW/api/pattern-runner/launch"
   curl -sN -b jar "$PREVIEW/api/pattern-runner/stream"
   curl -si -b jar -X POST "$PREVIEW/api/pattern-runner/stop"
   ```

A preview with deployment protection needs a protection bypass header on each
request.
