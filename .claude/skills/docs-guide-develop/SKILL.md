---
name: docs-guide-develop
description: Run a developmental editing pass on a Temporal guide (a docs.temporal.io/guides tutorial) — judge whether it teaches well. Check that it reads like a tutorial organized around what the user wants to do (verbs, not nouns), uses concrete action verbs over vague cognitive ones, has complete and correctly ordered steps with just-in-time explanation, leads steps and sentences with the action, and is pitched at its audience. Use this skill when someone asks to developmentally edit a guide, do a dev-edit or content pass, improve the writing or teaching quality, make a guide clearer or more useful to the reader, check that it's organized around user goals, or review how a guide reads — as opposed to its template structure or whether its code runs. Stage 3 of the guide pipeline: it assumes the structural pass (docs-guide-revision) and the technical-accuracy pass (docs-guide-test) have run, and it leaves mechanical style and terminology to the Vale copyedit pass.
---

# Developmentally edit a guide

You take a guide that already has the right structure and working code, and you judge whether it actually *teaches* — then return specific, reader-focused edits. This is editorial judgment, not a checklist a linter can run: the question at every level is "does this help the reader do the thing they came to do?"

The guiding idea, from the reference [Verbs, not Nouns](references/verbs-not-nouns.md): a tutorial is a **verb**, not a noun. A reference tells the reader what something *is* and is organized around the product; a tutorial tells the reader how to *do* something and is organized around the reader's goal. Find the verb, and move it up front — in the document's organization, in each step, and in each sentence. Read `references/verbs-not-nouns.md` before starting; it holds the rubric and the before/after examples this skill applies. [references/digitalocean-guidelines.md](references/digitalocean-guidelines.md) points to a complementary external reference. The Validated Patterns toolkit's [Style](https://github.com/temporal-sa/validated-patterns-toolkit/blob/main/skills/validated-pattern-writing/references/style.md) and [Code Sandwich](https://github.com/temporal-sa/validated-patterns-toolkit/blob/main/skills/validated-pattern-writing/references/code-sandwich.md) references are the source for the Code Sandwich quality and global-audience checks below.

## Where this pass sits

The guide review pipeline has four stages, each a separate concern:

1. **Structure** — `docs-guide-revision`: the template skeleton (intro, prerequisites, `Step N` sections, Code Sandwich, Outcomes).
2. **Technical accuracy** — `docs-guide-test`: does the code assemble and run.
3. **Developmental edit** — *this skill*: does it teach well.
4. **Copyedit** — Vale (`vale --config .vale-ci.ini docs/`) plus the word-choice rules in `AGENTS.md`: terminology, grammar, mechanical style.

Run this pass after stages 1 and 2, so you're editing prose inside a settled structure and over code that works. If the guide clearly hasn't had the structural pass (no `Step N` sections, a "Problem statement / Solution" intro), say so and recommend `docs-guide-revision` first rather than reconstructing the skeleton here.

## Boundaries: what this pass does not do

This is the pass most likely to drift into the others. Hold the line.

- **Don't re-do the template — that's `docs-guide-revision`.** It already owns the section skeleton, the three-paragraph intro and its "you'll [verb]" promise, the prerequisites layout, the presence of transitions, the Outcomes payoff, and the Code Sandwich's shape: that every snippet has a lead-in and an explanation, and where code is split. Don't restructure sections, re-split snippets, or rewrite the intro to a different shape. Whether each layer of the sandwich actually teaches is this pass's job (see below). If a structural rule is broken, note it and point to the structural pass.
- **Don't flag mechanical style or terminology — that's the Vale copyedit pass.** Do **not** raise: Temporal term capitalization and substitutions; the banned fillers `simply` / `easily` / `just`; marketing intensifiers (`powerful`, `robust`, `seamless`, `leverage`, `unlock`); heading sentence-case; relative-vs-absolute links; em-dash use. Vale and `AGENTS.md` own these, and flagging them here duplicates stage 4. (You will still *rewrite* sentences for the reasons below, and those rewrites should happen to be clean — but the finding is about teaching, not about a lint rule.)
- **Don't change code or technical claims — that's `docs-guide-test`'s territory and the author's.** Never rename identifiers, change values, add or remove statements, or alter a limit, version, Event count, or API behavior. If code or a claim looks wrong, leave it and raise it in the notes. The split: whether the code does what the text says is a yes-or-no accuracy question for `docs-guide-test`; whether the text explains the code well enough for this reader is yours. When you can't tell which one a finding is, ask whether fixing it would change a fact. If it would, it belongs to `docs-guide-test`.
- **Don't invent facts.** If a step seems to be missing or out of order, say what's missing from the reader's side; don't write the missing procedure from guesswork.

## What this pass owns

The developmental judgment no template checklist or linter can make. Apply the rubric in `references/verbs-not-nouns.md` at each level:

- **Document — is it a tutorial, and is it organized by verb?** Does it read as a user-focused tutorial (meant to be read start to finish) rather than a product-focused reference? Is it organized around what the reader wants to *accomplish*, not around a tour of the product's nouns? Is the reader the hero — does the guide smooth their path, or show off the technology?
- **Verb choice — concrete over cognitive.** Steps and promises should use action verbs the reader can *do* and verify (create, install, configure, deploy, troubleshoot), not vague cognitive verbs (know, understand, learn, use). "You'll **add** a server," not "You'll **learn how to** add a server." The structural pass enforces this for the intro's promise; extend it to every step heading and action sentence.
- **Step level.** Each step leads with its verb; steps are complete and in the right order (a reader following them in sequence never hits a gap or a forward reference); explanation arrives just in time, where it's needed, not front-loaded; steps are short; and each is signposted (it opens by saying what it does and closes by saying what was accomplished — the structural pass requires the signposts exist; you judge whether they actually orient the reader).
- **Code Sandwich quality.** The structural pass makes sure every snippet has a lead-in and an explanation. You check whether they do their jobs:
  - The lead-in names the problem or need the code solves and why the step is necessary. "Add the following code:" alone isn't a lead-in.
  - The explanation points to specific identifiers or lines, says what each does and why it's written that way, and ties back to the need the lead-in named. Flag explanations that walk through the code line by line with no "why." Also flag ones that skip parts as obvious; assume the reader is seeing the pattern for the first time.
  - Commands and configuration values get the same treatment as code: the reader learns what a command does and why they're running it, not only what to paste.
  - The explanation stays with its snippet. Flag a step that shows several snippets and explains them all at the end.
- **Paragraph level.** Concise, relevant to the step at hand, and not fragmented by needless subheadings.
- **Sentence level.** Lead with the action, not the object or a throat-clearing clause ("Open the config file to change the firewall settings," not "The firewall settings are the next thing you need to change, so…"). Prefer active voice. Break a compound procedure described in one run-on sentence into discrete sentences or steps.
- **Voice and audience.** Confident and direct, in the audience's own vocabulary. Write for every experience level: define or link a term on first use unless the guide's Prerequisites already cover it. (The "avoid easy/simple" and "no marketing copy" rules live in stage 4 — don't duplicate them, but a rewrite you make for clarity will naturally drop them.)
  - **Global audience.** Write for readers whose second language may be English. The prose should be friendly but formal, with no idioms, slang, jokes, or cultural references, and should aim for roughly a 6th to 9th grade reading level. Rewrite nested parentheticals as separate sentences.
  - **Point of view.** Address the reader as "you." Don't use "I," don't use "we" or "let's" (the author isn't there with the reader), and don't refer to the reader in the third person ("the user should…").
  - **Respect.** Use gender-neutral language. Don't mock people or their technology choices. Vale's inclusive-language coverage is a known gap (see `.vale.ini`), so this pass is where it gets caught.

## Workflow

1. Read the whole guide as the target reader would, start to finish. Decide who that reader is and what they came to do.
2. Confirm the guide has had the structural and accuracy passes. If not, stop and recommend the right earlier skill.
3. Go level by level through the rubric above. For each problem, locate it, name why it hurts the reader, and write a concrete before→after rewrite — the same before/after form the reference uses.
4. Sort findings by impact on the reader: organization and missing or misordered steps first, then Code Sandwich quality, then step and sentence rewrites, then voice and audience. Drop anything that belongs to Vale or the structural pass.
5. Deliver the review (see Output). Apply the edits into a revised draft only if the author asks.

## Output

1. **A developmental review** in the reply: a prioritized list of findings. Each finding gives the location (section or step), the issue in one line from the reader's point of view, why it matters, and a before→after rewrite. Group small related sentence fixes rather than listing each alone.
2. **Editor's notes** after the findings: anything the author must decide — a step that looks missing or out of order, content whose audience is unclear, a technical claim or code smell you noticed but didn't touch, and anything you deferred to the structural or Vale pass so the author knows it wasn't missed, just out of scope here.
3. **A revised draft** only on request. If you apply edits, change prose only, inside the existing structure, preserving every code block, link, and MDX element exactly — the same preservation rules as `docs-guide-revision`.
