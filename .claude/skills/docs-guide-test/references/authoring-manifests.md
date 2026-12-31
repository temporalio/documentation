# Authoring a guide manifest

A manifest is the entire per-guide contract. `scripts/run_guide_test.py` is generic; everything specific to one guide
lives in `manifests/<guide-id>.json`, where `<guide-id>` matches the guide's file stem under `docs/guides/`.

## Decide the kind of guide first

Not every guide can run cleanly on a local machine. Classify it before writing a runnable manifest:

- **Self-contained** — code needs only a Temporal server and the SDK. Activities log or compute; they do not call live
  third-party services. These are the guides this skill runs. (Pilot: `entity-pattern-loyalty-points`.)
- **External-dependency** — Activities call real APIs (SendGrid, OpenAI, Stripe, a database you don't have). These
  can't go green locally without credentials or a mock layer. Write a `skip` manifest until a mock layer exists.
- **Cloud / environment-bound** — requires Temporal Cloud, a cloud account, or special infrastructure. Out of scope;
  write a `skip` manifest.

A `skip` manifest records the decision so the guide isn't silently untested. A skipped guide still gets its code
extracted, its static checks, and its `code` and `unverifiable` claims checked (see
[authoring-claims.md](authoring-claims.md)); only the server, worker, and driver are skipped. Add `extract` settings to a
skip manifest when the guide needs a non-default extraction mode:

```json
{
  "guide": "docs/guides/rate-limit-downstream-apis.mdx",
  "skip": "Activities call live SendGrid/OpenAI/Stripe APIs; needs a mock layer before it can run locally."
}
```

## Fields for a runnable manifest

| Field | Required | Meaning |
|-------|----------|---------|
| `guide` | yes | Repo-relative path to the `.mdx`. |
| `language` | yes | `python` or `typescript`. Also the fenced-block tag to extract, unless `extract.lang` says otherwise. |
| `python` | python | Python version `uv` provisions for the run (e.g. `"3.12"`). Keep it within the guide's stated minimum and a version the SDK ships wheels for. |
| `pip` | python | Dependencies to install, as pip requirement strings. Mirror the guide's prerequisites (e.g. `["temporalio>=1.7.0"]`). |
| `npm` | typescript | Runtime dependencies for the scaffolded `package.json`, as `{"name": "range"}`. Mirror the guide's prerequisites, and list every package the guide imports even when another package pulls it in. |
| `npm_dev` | typescript | Dev dependencies, as `{"name": "range"}`. Include `typescript` (the type check needs it) and `ts-node` (to run `.ts` files). |
| `tsconfig` | no | `compilerOptions` overrides merged into the harness's default `tsconfig.json`. A `tsconfig.json` or `package.json` the guide itself shows, named in the prose above its `json` block, is used instead. See [TypeScript guides](#typescript-guides). |
| `extract.lang` | no | Fenced-block tag to extract when it differs from `language` (for example `ts`). |
| `extract.mode` | no | `"concat-header"` (default): a `# name.ext` header starts a file and following header-less blocks append to it (Code Sandwich guides). `"comment-header"`: a block whose first line is `# name.ext` is one complete file, header-less blocks ignored (guides not yet converted). `"prose-filename"`: the filename comes from the prose just above the block. See [Extraction notes](#extraction-notes). |
| `extract.exclude` | no | Filenames to leave out of the run even though they carry a header (e.g. a determinism-replay helper that needs a saved history). |
| `server` | no | A step (see [Steps](#steps)), usually `{"guide": "<text>"}`, that starts the dev server with the guide's own command, so its `--namespace` and `--search-attribute` flags are what the run gets. Without it, the harness runs a plain `temporal server start-dev`. See [Setup steps](#setup-steps). |
| `setup` | no | Steps (see [Steps](#steps)) run once after the server is ready and before the worker, for state the guide expects to exist but a fresh `temporal server start-dev` does not create: custom Search Attributes, extra Namespaces. A failing step fails the run (see [Setup steps](#setup-steps)). |
| `worker` | yes | Step that starts the worker (a command string, or `{"guide": ...}` to run the guide's own block), relative to the reconstructed source dir. `python <file>` runs under the provisioned venv; for TypeScript, CLIs in `node_modules/.bin` (such as `ts-node`) are on PATH. |
| `driver` | yes | Step that drives the scenario (the guide's "starter"), or a list of steps run in order. Output of the foreground steps is concatenated, and the first non-zero exit stops the list. Its captured output is what assertions check. A step can run one of the guide's shell blocks, or start a background service; see [Steps](#steps). |
| `driver_files` | no | Harness-owned files to add to the project, as `{"dest/in/project": "path/under/manifests/"}`. Use for a checker script when the guide's own program doesn't exercise the behavior it claims. Keep them in `manifests/drivers/<guide-id>/`. TypeScript checkers can add the shared helpers from `drivers/_shared/typescript/guide-check.ts`; see [Checkers](#checkers). |
| `startup_wait_seconds` | no | Seconds to let the worker register before the driver runs (default 4). |
| `driver_timeout_seconds` | no | Hard cap on the driver (default 120). |
| `assert.stdout_contains` | yes | Exact substrings the driver's output must contain. Pick lines that prove the behavior ran. |
| `assert.driver_exit_zero` | no | Require the driver to exit 0 (default true). |
| `checks.unused_imports` | no | Static check: imports the code never uses. Default on; set `false` to skip (see [Static checks](#static-checks)). |
| `checks.unhandled_failures` | no | Static check: unhandled failure paths. Default on; set `false` to skip. |
| `checks.undefined_names` | no | Static check: names defined nowhere in the reconstructed project. Default on; set `false` to skip. |
| `checks.nondeterminism` | no | Static check: wall-clock/randomness/I/O in Workflow code. Default on; set `false` to skip. |
| `checks.typecheck` | no | TypeScript only: run `tsc --noEmit --noUnusedLocals` as the static check. Default on. Unused-declaration diagnostics are reported as `unused_imports`, everything else as `typecheck`. The four Python checks above don't apply to TypeScript. |
| `checks.install` | no | Compare the guide's install commands with the code's imports and this manifest's dependencies. Default on; set `false` to skip (see [Install check](#install-check)). |
| `checks.fail_on_findings` | no | Make static and install-check findings fail the run (default false — findings are advisory). |
| `checks.exclude` | no | Filenames the static checks skip (e.g. a deliberately-minimal snippet). |
| `_notes` | no | Free text: where the expected numbers come from, caveats, why anything is excluded. |

## Writing good assertions

The test is only as good as its assertions. "It didn't crash" is weak — a guide can run to completion while computing
the wrong thing. Instead, work out the end state the driver *should* produce from the guide's own logic, and assert the
exact output lines that encode it.

For the loyalty pilot, the driver sends `+500` then `+750` (balance and lifetime become 1250, tier crosses into Silver
at 1000), redeems `200` (balance 1050), then sends `10 × +100` (balance 2050, lifetime 2250, still Silver below the
5000 Gold threshold). Each of those transitions has a printed line, and all four are asserted — so a change that broke
accrual, tiering, redemption, or the batch path would fail a specific assertion and point at the culprit.

Prefer a few meaningful lines over many trivial ones. If the guide's driver doesn't print enough to assert on, that is
itself worth noting to the guide's author; don't weaken the test to match thin output.

## Static checks

The end-to-end run catches a guide whose happy path broke. It cannot catch defects that leave the happy path green: an
import the code never uses, or a failure path that never runs because nothing failed. Both are things human reviewers
have flagged on real guide PRs (an unused `import asyncio`; a `wait_condition` timeout and an exhausted Activity retry
that each fail the Workflow uncaught). So after reconstructing the project, the harness also runs
`scripts/static_checks.py` over the extracted source — pure `ast` parsing, no server, no execution — and prints a
`STATIC CHECKS` section.

Four checks run, all on by default:

- **`unused_imports`** — an imported name the file never references. Handles `import a.b` / `as` aliases / `from m import
  x`, treats `__all__` entries and names inside quoted annotations (`client: "Client"`, the usual use of an
  `if TYPE_CHECKING:` import) as used, and skips `from __future__` and star-imported files. Blind spot: a name used only
  in a string outside an annotation, such as `typing.cast("Client", x)`, reads as unused.
- **`unhandled_failures`** — two Temporal-specific smells: a `workflow.wait_condition(..., timeout=...)` with no enclosing
  `try`/`except` for `asyncio.TimeoutError`, and an `execute_activity*` call with no surrounding `try`/`except` when the
  file builds a `RetryPolicy(maximum_attempts=...)` (a bounded policy is what makes an exhausted retry terminal). The list
  of patterns is meant to grow.
- **`undefined_names`** — a name loaded but defined nowhere in the *whole* reconstructed project (resolved across every
  extracted file at once, since guides split code over worker/workflow/activities files that import each other). This is
  the completeness check: a flagged name is usually a block the guide forgot to show or a rename it half-applied. It
  flattens all scopes into one defined-set to keep false positives near zero, and backs off entirely if any file has a
  `from m import *`. Blind spot: a name defined in one function but used undefined in another won't be caught (a
  deliberate bias toward precision).
- **`nondeterminism`** — wall-clock reads (`datetime.now`, `time.time`), randomness (`random.*`, `uuid.uuid4`,
  `secrets.*`), or I/O (`requests`/`httpx`/`urllib`/`socket`, bare `open`/`input`) called **inside a class decorated
  `@workflow.defn`**, where they break replay; the finding names the `workflow.*` equivalent. Scoped to Workflow classes,
  so Activities and plain helpers — which may read the clock or do I/O — are left alone. Only module-qualified calls and
  bare `open`/`input` are matched; a `from random import randint` style import is a known blind spot.

These are **heuristics reported for a human to judge, not proof of a bug**, so they are **advisory by default**: findings
print but do not change the exit code, and a working guide stays green. A manifest that wants them enforced sets
`checks.fail_on_findings: true`. Turn a check off with `"unused_imports": false` (or `"unhandled_failures": false`), and
exempt specific files with `checks.exclude`:

```json
"checks": {
  "unused_imports": true,
  "unhandled_failures": true,
  "undefined_names": true,
  "nondeterminism": true,
  "fail_on_findings": false,
  "exclude": ["minimal_snippet.py"]
}
```

Omit `checks` entirely and both run advisory. A real finding is a note for the guide's author, the same as a failed
assertion — don't silence it with `exclude` to make a page look clean; `exclude` is for a file where the check genuinely
doesn't apply.

## Install check

The harness installs dependencies from the manifest (`pip`, or `npm` and `npm_dev`), not from the guide. If the two
drift apart, the test can pass while a reader's build fails. The install check reads the install commands the guide
shows the reader, in shell blocks and in inline code such as a prerequisite's `pip install temporalio`, and reports:

| Finding | Meaning |
| --- | --- |
| `install_none` | The guide shows no install command at all. |
| `install_missing` | The extracted code imports a package that no install command installs and no file in the guide defines. A reader's build fails here. |
| `install_manifest_only` | The manifest installs a package the guide doesn't, so the test environment has something the reader's doesn't. |
| `install_guide_only` | The guide installs a package the manifest doesn't, so the test runs without it. |
| `install_version` | The guide and the manifest pin different versions. |

It recognizes `npm install`, `npm i`, `yarn add`, and `pnpm add` for TypeScript, and `pip install`, `python -m pip
install`, `uv add`, `uv pip install`, and `poetry add` for Python. Python import names are mapped to package names for
the common cases where they differ, such as `yaml` and `pyyaml`. A skipped guide's manifest installs nothing, so for
those the check reports only `install_none` and `install_missing`.

Findings are advisory unless `checks.fail_on_findings` is set. Fix the guide when it's the guide that's wrong (a
missing install command or package); fix the manifest when it has drifted from the guide.

## Setup steps

Some guides depend on server state a fresh `temporal server start-dev` doesn't have: custom Search Attributes or a
non-default Namespace. Without it, `start_workflow`, `upsert_search_attributes`, or the Worker's connection fails.

Create that state the way the guide tells the reader to, so a guide that leaves out a step fails the test. When the
guide starts the dev server with flags, point `server` at that block. The harness then starts its server with the
guide's command instead of a plain `start-dev`:

```json
"server": {"guide": "--search-attribute DocumentId=Keyword"}
```

When the guide runs separate commands against a running server, such as `temporal operator search-attribute create`,
list them in `setup`. The harness runs each one after the server is ready and before the worker:

```json
"setup": [
  {"guide": "--name PlayerStatus --type Keyword"}
]
```

Each `setup` entry is a step (see [Steps](#steps)) run from the project directory with a 120-second cap. A non-zero
exit fails the whole run, because the guide's code depends on the step. Don't create anything in `server` or `setup`
that the guide doesn't tell the reader to create: that hides the gap a reader would hit. `reliable-document-approvals`
once created its Namespace and Search Attributes in `setup` while the guide never mentioned them, and the test passed
setup while readers got "Namespace not found."

## Steps

`setup`, `worker`, and each `driver` entry is a step: a command string, or an object. An object runs either a command
(`run`) or one of the guide's own shell blocks (`guide`):

```json
"driver": [
  {"guide": "npm run web", "background": true, "wait_port": 3000},
  {"guide": "npm run workflow"},
  "ts-node src/check.ts",
  {"guide": "--workflow-id LOAN-002 --name retry"},
  {"guide": "LOAN-003/fix"}
]
```

| Key | Meaning |
| --- | --- |
| `guide` | Text that picks one `bash`, `sh`, `shell`, or `zsh` block in the guide. Matching ignores whitespace and `\` line continuations. The whole block runs as written with `bash -e`, from the project directory, so a block with several commands stops at the first failure. |
| `run` | A command string, the same as a plain string step. |
| `background` | Start the step and move on without waiting for it, like a reader's second terminal. The harness stops it at the end. Use it for a web service or a second Worker. |
| `wait_port` | For a background step: wait until this localhost port accepts connections before the next step. |
| `wait_seconds` | For a background step: then wait this long. Defaults to 2 seconds without `wait_port`, 0 with it. |

Prefer `guide` whenever the guide shows the command the reader runs. The test then runs the guide's text, so a command
the guide gets wrong fails the run, and a command copied into the manifest can't drift from the guide. A `guide` match
that finds no block, or more than one, fails the run before the server starts: either the guide changed the command or
the match is too loose. Blocks marked `excerpt` are never matched.

Leave out the blocks the harness already does for the reader: installs (`npm install`, `pip install`), `temporal server
start-dev`, and `cd` into the project. The worker step usually stays a `run` command unless the guide's block starts
it exactly as the harness should. For Python guides, the venv's `python` is first on PATH, so a block that says `python
worker.py` uses the guide's dependencies.

Foreground output, from blocks and commands alike, goes into the driver output that assertions and runtime claims
check. Output from background steps goes to a separate log, printed when the run fails.

## Extraction notes

`concat-header` is the default (described last, below); the other two modes are opt-in, set with `extract.mode`.

In every mode, a block whose fence carries the `excerpt` marker is never extracted:

````mdx
```typescript excerpt
const compensations: Compensation[] = [];
```
````

Use it for code shown to explain a change, a variant, or a fragment of a larger version that the reader doesn't paste
into a file. Without it, `concat-header` appends a header-less excerpt to whichever file came before it, which breaks
that file. The marker goes in the guide, not the manifest, so it survives edits to the surrounding text; Docusaurus
ignores it when rendering. Fence tags match by language (`py` and `python`, `ts` and `typescript`), and other fence
metadata, such as a `{12}` line highlight, doesn't stop a block from being extracted.

`comment-header` mode keys on the `# filename.py` header and takes the **first** block per filename, ignoring any
header-less blocks. Use it for a guide not yet rewritten in Code Sandwich form: such a guide often shows a complete file
once, then later a header-less variant ("add `versioning_behavior=...`"), and first-block-wins runs the real file while
ignoring the variant — whereas the default `concat-header` would append that variant and corrupt the file.
`celery-to-standalone-activity` and `durable-gaming-sessions` pin `comment-header` for exactly this reason (see their
`_notes`); drop the pin when the published guide moves to Code Sandwich.

`prose-filename` mode is for guides that name each file in the prose above the block ("Create a file named
`models.py`:") instead of in a first-line comment. It takes the nearest backtick-quoted `name.ext` within a few
non-empty lines above the fence, and keeps the same first-block-wins and `exclude` behavior. Use it only when a guide
follows that convention end to end; `comment-header` is more precise when the guide uses in-block headers, so it stays
the default. `reliable-document-approvals` uses `prose-filename`.

`concat-header` mode is the **default**, for guides written with the **Code Sandwich** technique (the structure the
`docs-guide-revision` skill produces): one file is introduced by a `# name.ext` header block holding just the imports,
then built up across many header-less blocks interleaved with prose. Here a header *starts or switches* the current file and every following
header-less block in the target language is appended to it, so the file is concatenated rather than taken from its first
block. It relies on the guide presenting each file's blocks contiguously and at the right indentation — method blocks
shown indented under their class, not dedented to column 0 — so a block that pastes a method at column 0 reconstructs a
module-level function and breaks the file. An excluded file's continuation blocks are skipped along with its header.

A guide sometimes restates a whole file at the end of a step ("Assemble the complete file"). The Code Sandwich
convention puts the `# name.ext` header only on a file's *first* snippet, so a header that reappears for a file already
opened is read as that restatement, not a resumption: the restated block and its continuations are skipped (and listed
under `skipped_duplicate`) rather than appended, which would otherwise duplicate every line. The file stays as the
incremental snippets assembled it — the build-it-up path a reader follows — so if the complete-file block and the
snippets disagree, the run goes red, which is a real finding about the guide. (A guide that restates the complete file
*without* its header can't be told apart from a continuation and would still duplicate; keep the header on a complete-file
block, or pin `comment-header`.)

After a `concat-header` run, spot-check the reconstruction (`--keep`, or extract on its own) before trusting a red
result: a failure can mean the blocks don't assemble that way, not that the code is broken.

### Multi-package guides (subdirectories in the filename)

A filename header can carry a subdirectory — `# activities/payment.py`, `# workflows/order.py`. The extractor
preserves that path instead of flattening it to a bare filename, so a guide that splits its code into subpackages
reconstructs its real layout and imports like `from activities.payment import charge` resolve. This works in every mode
(`comment-header`, `prose-filename`, `concat-header`); `exclude` entries match either the bare filename (`payment.py`)
or the full relative path (`workflows/order.py`). A header that would write outside the output directory (an absolute
path, or one with `..`) is refused.

For Python, the extractor also drops an empty `__init__.py` into each reconstructed subdirectory that holds a `.py`
file and doesn't already ship one, so the packages import; those paths are listed under `packages` in the extract
summary. The runner adds the reconstructed source directory to `PYTHONPATH` (on top of running from it), so a guide
imports the same whether its entrypoint sits at the root (`python worker.py`), runs as a module (`python -m
pkg.worker`), or lives in a subdirectory. A flat guide — every file at the top level — is unaffected: no subdirectories
means no `packages` created, and the file list is identical to before.

## Runnable manifests that currently fail

A runnable manifest whose guide is genuinely broken should stay runnable and go red — that red is the finding the skill
exists to surface, and the assertions still encode the intended green state for when the guide is fixed. Don't convert
such a guide to a `skip` (that's for external/cloud guides that *can't* run locally) and don't weaken its assertions to
make it pass. Record the root cause in `_notes`. Two self-contained guides are in this state today:
`durable-gaming-sessions` and `reliable-document-approvals`, both from a `class X(str, enum.Enum)` field that does not
round-trip through Temporal's default JSON converter (it deserializes as a list of the string's characters);
`reliable-document-approvals` also loses the approval Signal in a `_wait_for_decision` reset.

## TypeScript guides

TypeScript guides show `src/*.ts` files and run them with npm scripts (`npm start`, `npm run workflow`). They don't
always show the `package.json` or `tsconfig.json` those scripts need.

- When the guide shows a `tsconfig.json` or `package.json` in a `json` code block, with the filename in the prose just above
  it ("Create a file named `tsconfig.json`:"), the harness uses the guide's file. The reader builds with that file, so the
  test does too. A `package.json` from the guide gets any `npm` or `npm_dev` dependency it doesn't list, since a reader's
  `npm install` step adds those.
- Otherwise the harness writes them: a `package.json` with the manifest's `npm` and `npm_dev` dependencies, and a
  `tsconfig.json` with a conventional Node/CommonJS setup (`es2021`, `strict`, `esModuleInterop`,
  `include: ["src/**/*.ts"]`) plus any `tsconfig` overrides.

Then it runs `npm install`.

Write `worker` and `driver` as the commands the npm scripts would run, such as `ts-node src/worker.ts`, rather than
`npm start`, because the scaffolded `package.json` has no scripts. ts-node type-checks as it runs, the same as a reader's
`npm start`, so a type error in the guide fails the run. A `driver` entry can also be a CLI command the guide tells the
reader to run, such as `temporal workflow update execute ...`; `temporal` and the project's `node_modules/.bin` are on
PATH.

### Checkers

When the guide's own client only starts Workflows and exits, or the guide claims something its client doesn't print,
add a checker with `driver_files` and list it after the client in `driver`. The checker imports the guide's Signal,
Query, and Update definitions and prints one line per claim, which the manifest asserts.

Build it on the shared helpers in `manifests/drivers/_shared/typescript/guide-check.ts`, added through `driver_files`:

```json
"driver_files": {
  "src/guide-check.ts": "drivers/_shared/typescript/guide-check.ts",
  "src/check.ts": "drivers/<guide-id>/check.ts"
}
```

| Helper | Does |
| --- | --- |
| `runCheck(async (client) => …)` | Connects to the dev server, runs the checks, and exits non-zero on any error. |
| `report(label, fields)` | Prints `label key=value …`, the line an assertion or a claim's `expect` matches. Arrays print comma-separated. |
| `waitForQuery(handle, query, done)` | Queries until `done(result)` is true, then returns the result. |
| `waitFor(what, fn)` | Polls `fn` until it returns a value. |
| `listWorkflowIds(client, query, expect)` | Runs a Visibility list filter, waiting until `expect` appears. |
| `expectFailure(handle)` | Awaits a Workflow that should fail and returns the root cause, such as the `ApplicationFailure`. |

A checker that has to run before and after a step the reader does by hand can take a phase argument
(`ts-node src/check.ts before`), with the guide's CLI command between the two phases in `driver`. See
`manifests/drivers/fixture-typescript-order-approval/check.ts` for an example.

### The TypeScript fixture

`fixture-typescript-order-approval` is a harness self-test, not a published guide. Its guide lives in
`fixtures/typescript-order-approval.mdx`, outside `docs/`, so the site never builds it. It's laid out differently from
`recover-without-restart` (`ts` fences, nested `src/` directories, its own `tsconfig.json`, an Update with a validator,
a CLI step, and a claims ledger). Run it after changing the TypeScript support or the shared helpers:

```bash
python3 .claude/skills/docs-guide-test/scripts/run_guide_test.py fixture-typescript-order-approval
```
