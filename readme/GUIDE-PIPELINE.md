# Guide review pipeline

The guide review pipeline is a set of Claude Code skills that review a tutorial under `docs/guides/` before it ships.
The `docs-guide-review` skill runs these four stages in order and writes one report:

| Stage            | Skill                 | What it does                                |
| ---------------- | --------------------- | ------------------------------------------- |
| 1. Structure     | `docs-guide-revision` | Applies the guide template.                 |
| 2. Accuracy      | `docs-guide-test`     | Runs the code and checks claims about it.   |
| 3. Developmental | `docs-guide-develop`  | Judges whether the guide teaches well.      |
| 4. Copyedit      | Tone pass and Vale    | Reviews tone, then runs the CI-scoped Vale. |

Each stage's checks are listed in [docs-guide-review](../.claude/skills/docs-guide-review/SKILL.md#the-pipeline). The
skills live in `.claude/skills/`, so Claude Code loads them for anyone who opens this repository.

## Set up your machine

Clone this repository and start Claude Code from the repository root. Then install the tools stage 2 and stage 4 need:

- The [Temporal CLI](https://docs.temporal.io/cli), which runs the local dev server.
- [uv](https://docs.astral.sh/uv/), for Python guides. The harness uses it to run each guide on the Python version its
  manifest names.
- Node.js and npm, for TypeScript guides.
- Vale 3.20 or later. See [Commands](../AGENTS.md#commands).

If the Temporal CLI, uv, or Node.js is missing, stage 2 tries to install it with Homebrew.

Stop any other local Temporal server before you run stage 2. Stage 2 starts its own server on port 7233 and stops if
that port is in use.

## Review a guide

In Claude Code, ask for a review and give the guide's path:

```text
/docs-guide-review docs/guides/recover-without-restart.mdx
```

A plain request such as "review the recover-without-restart guide" works too. For a new draft, save it as an `.mdx` file
and give that path.

The report opens with a readiness line: `Ready to publish`, `Needs author decisions`, or `Blocked`. Broken code and
claims that the code contradicts block publishing. Vale errors block the merge because CI runs the same check.
Everything else is advisory. See [Gating](../.claude/skills/docs-guide-review/SKILL.md#gating).

Stage 1 writes the revised draft next to the input as `<name>.revised.mdx`. The stage 3 and stage 4 findings are
suggestions; ask Claude to apply them if you want an edited draft. Before you commit, copy the revised draft over the
original and delete the `.revised.mdx` file, because Docusaurus builds every `.mdx` file under `docs/`.

## Run one stage

Ask for a single skill when you need only one check, for example "run docs-guide-develop on this guide" or "does the
loyalty-points guide still run?"

You can also run stage 2 without Claude Code:

```bash
python .claude/skills/docs-guide-test/scripts/run_guide_test.py entity-pattern-loyalty-points
```

To test a revised draft, or for the other flags, see
[Running a test](../.claude/skills/docs-guide-test/SKILL.md#running-a-test).

## Add a new guide to stage 2

Stage 2 needs two files for each guide, both under `.claude/skills/docs-guide-test/manifests/`:

- `<guide-id>.json`, the manifest. It names the language, dependencies, Worker and driver commands, and the output lines
  that prove the guide works. A guide that needs live external services or Temporal Cloud gets a `skip` manifest that
  records why.
- `claims/<guide-id>.json`, the claims ledger. It lists each sentence in the guide about what the code does, and how to
  check it.

When a guide is missing either file, stage 2 writes it before running the test. Review the new files and commit them in
the guide's pull request so the next run uses them.

If a run reports a stale claim, update the claims ledger in the guide's pull request. A stale claim means the guide or
its code changed after the claim was last checked. Expect some stale claims after a full review, because stage 1 rewords
sentences the ledger quotes.

The file formats are in [authoring-manifests.md](../.claude/skills/docs-guide-test/references/authoring-manifests.md)
and [authoring-claims.md](../.claude/skills/docs-guide-test/references/authoring-claims.md).
