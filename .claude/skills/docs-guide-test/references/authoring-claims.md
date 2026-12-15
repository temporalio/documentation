# Authoring a claims ledger

The claims check answers one question for each sentence that describes what a guide's code does: does the code do
that, yes or no? A false claim misleads the reader as much as code that doesn't run, so a false claim fails the run.

Whether the text explains the code well enough for the reader isn't part of this check. That's the developmental pass
(`docs-guide-develop`). When you can't tell which a problem is, ask whether fixing it would change a fact. If it would,
it's a claim.

Each guide's claims live in `manifests/claims/<guide-id>.json`, committed next to its manifest. The ledger is written
once by someone reading the guide, then re-checked by the harness on every run.

## What counts as a claim

A claim is a statement about what **this guide's code** does or prints:

- Counts, timeouts, and timing: "4 retries over about 15 seconds."
- Ordering: "records the transaction before updating the state."
- Output and state: "`LOAN-009` pauses at `verifyIncome`," "the Query returns this `LoanState`."
- Failure behavior: "if the notification fails, the Workflow logs the error and continues."
- Settings the prose summarizes: "SendGrid 1.5/sec, OpenAI 0.9/sec."

Not claims, for this check:

- General Temporal behavior that doesn't depend on the guide's code: "Signals are delivered at least once," "Continue-As-New
  is suggested around 4,096 Events." Those are facts about Temporal, checked across the docs by `docs-fact-sweep`.
- Advice and recommendations: "Deploy 2-5 Workers per Task Queue."
- How well something is explained.

## Pick a method for each claim

| Method | Use when | Entry needs | Status |
| --- | --- | --- | --- |
| `runtime` | The run can print something that proves the claim. | `expect`: a line the driver prints. | true if the output contains it; false if the driver finished without it; not_run if the driver didn't run or stopped early. |
| `code` | The claim is about the code's structure or arithmetic, or the run can't show it cheaply. | `verdict` (`"true"` or `"false"`), `reason`, `code_files`, `code_hash`. | the recorded verdict, or stale if the files changed. |
| `unverifiable` | The code isn't in the guide (an excerpt of a fuller version), or the claim needs live services. | `reason`. | can't verify. |

Prefer `runtime` when the run already exercises the behavior: it's re-checked every run and can't go stale. If the
guide's own driver doesn't print a line that proves the claim, add the line to a harness-owned checker (`driver_files`
in the manifest). Don't add `print` calls to the guide's code.

For a `code` claim, the `reason` should let a reviewer confirm the verdict without redoing the work: name the function
and the values, and for a false claim, say what the code actually does.

## Fields

```json
{
  "guide": "docs/guides/rate-limit-downstream-apis.mdx",
  "_notes": "Anything a later reader of this ledger needs to know.",
  "claims": [
    {
      "id": "retry-total-time",
      "where": "Retry Policy: Understanding the retry cadence",
      "quote": "Total time before failure: ~31 seconds across 5 attempts.",
      "method": "code",
      "verdict": "false",
      "reason": "maximum_attempts=5 counts the first attempt, so there are 4 retries: waits of 1, 2, 4, and 8 seconds, about 15 seconds.",
      "code_files": ["notification_workflow.py"],
      "code_hash": "d875a98f4dac"
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `id` | Short, stable name for the claim. |
| `where` | The section or step, so a reader can find it. |
| `quote` | The claim's text, copied from the guide. Matching ignores case, whitespace, backticks, emphasis, and link targets, so restyling doesn't break it. Keep it to the sentence or phrase that makes the claim. |
| `method` | `runtime`, `code`, or `unverifiable`. |
| `expect` | `runtime` only: the exact line the driver prints when the claim holds. |
| `verdict`, `reason` | `code` only: `"true"` or `"false"`, and why. `unverifiable` claims use `reason` too. |
| `code_files` | `code` only: the extracted files the verdict was judged against, as extracted paths (`src/web-service.ts`) or bare names (`activities.py`). |
| `code_hash` | `code` only: a hash of those files when the verdict was recorded. Leave it out when you add a claim; the run reports the current hash as stale, and you copy it in. |
| `_notes` | Optional free text. |

## Staleness

A claim is reported **stale** when:

- its `quote` is no longer in the guide, because the sentence was reworded or removed; or
- a `code` claim's files changed since its verdict was recorded (the hash no longer matches).

A stale claim is advisory. Re-read it: update the quote, re-judge the verdict and copy in the new `code_hash`, or delete
the claim if the guide no longer makes it. The hash covers whole files, so an unrelated edit to the same file also
marks the claim stale. Re-judging takes a moment, and it's better than missing a change.

Running against a revised draft (`--guide`) usually reports some claims stale, because the structural pass rewords
prose. That's expected: compare the stale quotes against the draft to see which claims it still makes.

## Results

The run prints a CLAIMS section, worst first, then one count line:

```
CLAIMS: 8 true, 1 false, 1 can't verify, 0 stale, 0 not run
```

A false claim fails the run (exit 1). Can't verify, stale, and not run are advisory. A guide with no ledger reports
"claims check not run."

Claims run even when the manifest skips the run (`skip`): the harness still extracts the code and runs the static
checks, so `code` and `unverifiable` claims are judged, and `runtime` claims report not_run.
