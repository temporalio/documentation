# DigitalOcean technical writing guidelines (external reference)

A complementary reference for the developmental pass:
https://www.digitalocean.com/community/tutorials/digitalocean-s-technical-writing-guidelines

DigitalOcean's tutorials are the model the "Verbs, not Nouns" rubric draws its examples from, and their public
guidelines are a good second opinion when a call isn't obvious. Consult the live page for the full text and current
examples; this file only summarizes the parts that bear on *developmental* editing, in this skill's own words, so the two
references don't drift.

Developmentally relevant points (paraphrased):

- **Write for the reader, at their level.** Decide who the tutorial is for and what they already know, then pitch
  explanation to that reader — enough to follow along, no tour of things they don't need.
- **State prerequisites up front** so the reader knows before they start whether the guide fits them. (In the Temporal
  guides this is a structural requirement the `docs-guide-revision` pass owns; here, judge whether the prerequisites are
  the *right* ones for the reader, not whether the section exists.)
- **Make steps imperative, complete, and ordered.** Each step is an action; a reader following them in sequence should
  never hit a gap, a forward reference, or an unexplained jump.
- **Explain the "why," not just the "what."** A step that says what to type but never why leaves the reader copying
  without understanding. Give the reason where it's needed.
- **Open and close deliberately.** An introduction that says what the reader will accomplish, and a conclusion that
  confirms it and points to what's next.
- **Tone: direct, second person, active voice, concise.** The mechanical end of this (terminology, banned fillers,
  marketing intensifiers) is enforced by the Vale copyedit pass and `AGENTS.md`, not here — see the boundary note in
  `SKILL.md`.

When DigitalOcean's guidance and the `verbs-not-nouns.md` rubric agree (they usually do), apply the rubric's wording,
since it's tuned to these examples. When only DigitalOcean covers a point (for example, how much background a given
audience needs), use its guidance and say so in the editor's notes.
