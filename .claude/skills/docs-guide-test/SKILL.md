---
name: docs-guide-test
description: Run a Temporal guide (a docs.temporal.io/guides tutorial under docs/guides/) end to end against a local Temporal dev server, to verify its code still works. Reconstructs the runnable project from the guide's inline code blocks, stands up `temporal server start-dev`, runs the worker and driver, and asserts the outcome the guide claims. Also checks each sentence about what the code does against the code (the claims check), so a false statement like a wrong retry count fails the run. Use for requests like "test the loyalty-points guide", "does the entity-pattern tutorial still run", "verify the guides build and run", "check that this guide's code works end to end", "does the code do what the guide says", or when an SDK or CLI release might have broken a tutorial and you need to run it to find out. Each guide is described by a manifest in manifests/; add a manifest to cover a new guide.
argument-hint: "<guide name, path, or manifest>"
---

# Test a Temporal guide end to end

Many guides under `docs/guides/` are tutorials whose code is shown inline, step by step. Readers are expected to
assemble those snippets into a working project and run it. This skill does exactly that, automatically: it rebuilds the
project from the guide's code blocks, runs it against a local Temporal server, and checks that it produces the result
the guide promises. The point is to catch a guide that has silently stopped working — an SDK rename, a changed default,
a snippet that no longer assembles — before a reader hits it.

## What this skill covers today

It runs **self-contained guides**: guides whose code needs only a Temporal server and the SDK, with no live
third-party APIs. The pilot is `entity-pattern-loyalty-points` (Python); `celery-to-standalone-activity` is another
green one. Python and TypeScript guides are supported; `recover-without-restart` is the TypeScript pilot, and `fixture-typescript-order-approval` is a TypeScript self-test
that keeps the harness from fitting only that one guide. Guides that call real external services (SendGrid, OpenAI, Stripe, and the like) can't go green locally
without credentials or a mock layer, and guides that require Temporal Cloud or a specific cloud environment are out of
scope. A manifest marks those explicitly rather than letting them fail noisily — see
[references/authoring-manifests.md](references/authoring-manifests.md). Every candidate guide under `docs/guides/` has a
manifest today (runnable or `skip`), so each is either tested or has a recorded reason it isn't.

A runnable manifest can legitimately come back red: when a self-contained guide's own code is broken, the harness
catches it, and that red is the finding. `durable-gaming-sessions` and `reliable-document-approvals` are in that state
now — both self-contained, both currently failing against the current SDK. The cause is in each manifest's `_notes` and
in [references/authoring-manifests.md](references/authoring-manifests.md).

Everything runs locally. The harness never sends data to an external service and never touches Temporal Cloud.

## How a test is described: the manifest

Each guide gets one manifest in `manifests/<guide-id>.json`. The manifest is the whole contract — the scripts are
generic, and all per-guide knowledge lives in the manifest. A manifest says which guide to read, which language and
dependencies it needs, how to start the worker and the driver program, and what the run's output must contain to count
as a pass.

The pilot manifest is [manifests/entity-pattern-loyalty-points.json](manifests/entity-pattern-loyalty-points.json).
Read it alongside this file; it's the clearest explanation of the schema. The full field reference and the rules for
writing a manifest for a new guide are in [references/authoring-manifests.md](references/authoring-manifests.md).

## Running a test

Use the orchestrator script. Point it at a manifest (or a guide id, which resolves to `manifests/<id>.json`):

```bash
python .claude/skills/docs-guide-test/scripts/run_guide_test.py entity-pattern-loyalty-points
```

To test a different copy of a guide, such as the revised draft from the structural pass, keep the manifest and pass
the file with `--guide`. The manifest still supplies dependencies, setup, driver, and assertions. If the copy is laid
out differently from the published guide, override the extraction mode with `--mode`:

```bash
python .claude/skills/docs-guide-test/scripts/run_guide_test.py recover-without-restart \
  --guide path/to/recover-without-restart.revised.mdx --mode concat-header
```

The script, in order:

1. **Checks prerequisites.** It needs the Temporal CLI (`temporal`), plus `uv` for Python guides or Node.js and npm
   for TypeScript guides. Missing ones are installed with
   Homebrew when the machine allows it, because the user opted into auto-install. `uv` runs the guide's code on a
   pinned Python version from the manifest, which keeps the test off whatever Python happens to be the system default
   and avoids missing-wheel surprises on brand-new Python releases. For TypeScript, the harness writes the
   `package.json` and `tsconfig.json` that guides rarely show, from the manifest's `npm` and `npm_dev` dependencies,
   and runs `npm install`.
2. **Reconstructs the project.** It extracts the guide's code blocks into a scratch directory. The default rule is
   Code Sandwich: a fenced `python` block whose first line is a `# filename.py` comment starts a file, and the
   header-less blocks that follow are appended to it — the structure the guides are being rewritten into. A guide not
   yet converted pins `extract.mode: comment-header` in its manifest (first complete block per file, header-less
   variants ignored), or `prose-filename`. See [references/authoring-manifests.md](references/authoring-manifests.md).
3. **Runs static checks over the reconstructed source.** Before anything executes, it parses the extracted files and
   reports four classes of defect a passing run can't catch: imports the code never uses; unhandled failure paths (a
   `wait_condition` timeout or an exhausted Activity retry that would fail the Workflow uncaught); names used but defined
   nowhere in the project (a block the guide forgot to show, or a rename); and non-determinism in Workflow code
   (wall-clock, randomness, or I/O that breaks replay). These are heuristics, printed as advisory findings by default —
   they don't turn a working guide red unless a manifest sets `checks.fail_on_findings`. For a TypeScript guide, the
   static check is the compiler instead: `tsc --noEmit --noUnusedLocals` after `npm install`, which covers unused
   imports, undefined names, and type errors. See [references/authoring-manifests.md](references/authoring-manifests.md).
   It also compares the guide's install commands with the packages the code imports and the manifest installs, so a
   package the reader is never told to install shows up. See
   [Install check](references/authoring-manifests.md#install-check).
4. **Starts a fresh local server.** It runs `temporal server start-dev`, which keeps state in memory, so every run
   starts clean and Workflow Ids never collide across runs. If port 7233 is already in use, the script stops and asks
   you to shut down the other server rather than silently reusing an unknown one.
5. **Runs the worker, then the driver.** The worker starts in the background; the driver (the guide's starter program)
   runs to completion with its output captured. A manifest step can run one of the guide's own shell blocks, picked by
   a piece of its text, so CLI and curl commands the guide tells the reader to run are tested as written. A step can
   also start a background service such as a web server. See [Steps](references/authoring-manifests.md#steps).
6. **Checks the assertions.** Each string the manifest expects in the output is checked against what the driver
   printed. All present means pass.
7. **Tears everything down** and prints a report. On failure it dumps the driver output and the tails of the worker and
   server logs so you can see what broke.
8. **Checks the guide's claims.** If the guide has a claims ledger (`manifests/claims/<guide-id>.json`), each sentence
   it lists about what the code does is checked: against the driver's output (`runtime`), against a recorded
   code-reading verdict that goes stale when the code changes (`code`), or recorded as `unverifiable`. The CLAIMS
   section ends with counts (true, false, can't verify, stale, not run). See [Claims check](#claims-check).

The last line is the overall `RESULT`. Exit code is 0 on pass, 1 on any failure: a failed run or assertion, or a false
claim. A static finding only counts when `checks.fail_on_findings` is set; stale and unverifiable claims are advisory.

A `skip` manifest skips steps 4 through 7 only. The harness still extracts the code, runs the static checks, and checks
the `code` and `unverifiable` claims, so a guide that can't run locally still gets its defects reported.

Pass `--keep` to leave the scratch directory and servers up for inspection, and `--verbose` to stream the logs.

## Adding a new guide

1. Read the guide and decide whether it's self-contained. If it calls external APIs or needs Cloud, write a manifest
   with the matching `skip` reason instead of a runnable one — that records the decision and keeps the guide out of the
   "silently untested" pile.
2. For a self-contained guide, work out the end state its driver program produces, and pick a few exact output lines
   that prove the important behavior ran (not just "it didn't crash"). Those become the assertions.
3. Write `manifests/<guide-id>.json` following [references/authoring-manifests.md](references/authoring-manifests.md).
4. Run it, and iterate on the assertions until a genuine pass is a genuine pass.
5. Write a claims ledger for the guide (see [Claims check](#claims-check)), including for a `skip` guide.

## Claims check

The claims check answers, for each sentence about what the guide's code does: does the code do that, yes or no? A false
claim fails the run, because it misleads the reader as much as broken code. It covers claims about this guide's code
and output only; general Temporal behavior belongs to `docs-fact-sweep`, and how well the text explains the code belongs
to `docs-guide-develop`.

Finding claims takes reading the guide, so you write the ledger; the harness re-checks it on every run. To add or
refresh a ledger:

1. Read the guide and list each claim about what its code does or prints: counts, timing, ordering, output, state, and
   failure behavior.
2. For each one, choose how to check it. Use `runtime` when the run can print a line that proves it, adding the line to
   a harness-owned checker (`driver_files`) if the guide's driver doesn't print it. Use `code` when it's about structure
   or arithmetic, and record the verdict and the reason. Use `unverifiable` when the code isn't in the guide or the
   claim needs live services.
3. Write `manifests/claims/<guide-id>.json`, leaving out `code_hash`. Run the guide: each new `code` claim reports stale
   with its current hash. Copy the hashes in and run again.
4. When a later run reports a claim stale, re-read it: update the quote, re-judge the verdict and copy in the new hash,
   or delete the claim if the guide no longer makes it.

The format, method choice, and staleness rules are in [references/authoring-claims.md](references/authoring-claims.md).

## When a test fails

A failure is a finding about the guide, not necessarily a bug in the harness. Common causes, roughly in order:

- The guide's code genuinely broke (an SDK rename, a changed signature). This is the case the skill exists to catch —
  report it with the failing output.
- The guide's snippets no longer assemble into the files the manifest expects (a renamed file, a block that lost its
  `# filename` header). Fix the guide or the manifest's extraction rule, and note which.
- A prerequisite version in the manifest drifted from what the guide now requires. Reconcile the two.

Before reporting a guide as broken, read the captured output to confirm the failure is the guide's and not a stale
assertion in the manifest.
