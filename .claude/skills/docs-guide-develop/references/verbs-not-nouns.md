# Verbs, not Nouns — the developmental rubric

Distilled from the talk *"Verbs, Not Nouns: Writing Documentation Users Want to Read"* by Brian MacDonald.
Slides: https://github.com/bmacdonald-editor/verbsnotnouns

The whole rubric comes from one idea: **a tutorial is a verb, not a noun.** Find the verb and move it up front — in how the document is organized, in each step, and in each sentence. The before/after pairs below are the examples to pattern-match against.

## Reference vs tutorial

Two kinds of docs, and a guide is the second:

| Reference (noun) | Tutorial (verb) |
| --- | --- |
| Comprehensive | Not comprehensive |
| Focused on the product | Focused on the user |
| Built for quick retrieval | Read beginning to end |
| man pages, API refs, code comments, READMEs | tutorials, how-tos, walkthroughs, use cases |

A tutorial **tells a story**: the user is the hero, and the doc smooths their path. A reference is organized by noun — it tells you what something *is*. A tutorial is organized by verb — it tells you how to *do* something. If a guide reads like a tour of the product's features, it's organized by noun and needs to be reorganized around what the reader wants to accomplish.

## Not all verbs are equal

Prefer **concrete action verbs** the reader can do and verify over **vague cognitive verbs**:

- Good (do these): create, install, configure, deploy, test, monitor, automate, integrate, secure, troubleshoot.
- Weak (avoid framing steps around these): know, understand, learn, use.

Move the real verb to the front and drop the cognitive wrapper:

- Before: *You'll learn how to add a server to your cluster.*
  After: *You'll add a server to your cluster.*
- Before: *You'll understand how to configure your firewall.*
  After: *Configure your firewall.*

(Grammar note from the talk: a gerund is the `-ing` form — install → installing, configure → configuring, troubleshoot → troubleshooting. Useful when a heading needs the verb as a noun.)

## Before you write: outline by what the user does

Don't start writing — brainstorm and outline around the reader's goal:

- What do you want users to *do*?
- Ask the users, if you can.
- Write down everything.
- Define discrete steps.
- Prioritize the use cases.

## Step level

- **Look for the verb** — each step is an action, led by it.
- **Complete and in order** — a reader doing the steps in sequence never hits a gap or a forward reference. (Example from the talk: "View a web page" isn't "enter the URL, press Enter" — it's start the browser, click the address bar, type the address, press Enter.)
- **Just-in-time learning** — introduce a concept where the reader needs it, not up front. (Define "URL" at the step that uses it, not in a preamble.)
- **Keep them short.**
- **Use signposts** — an introduction, transitions between steps, and a conclusion, so the reader always knows where they are.

## Paragraph level

- **Keep it concise.**
- **Make it relevant** to the step at hand.
- **Avoid subheadings** that fragment a short step.

## Sentence level

- **Look for the verb** — lead with the action, not the object or a setup clause.
  - Before: *The firewall settings are the next thing you need to change, so open the config file to do that.*
    After: *Open the config file to change the firewall settings.*
- **Use active voice.**
  - Before: *The newuser command is used to create a new user.*
    After: *Create a new user with the newuser command.*
- **Keep it short** — break a compound procedure into discrete sentences.
  - Before: *Configure the firewall by opening the config file for editing, navigating to the allowed ports section, adding the ports that you want to open, and saving the file.*
    After: *Configure the firewall by opening the config file for editing. Navigate to the allowed ports section. Add the ports that you want to open. Then save the file.*

## Tone

- **Be confident and casual.**
  - Before: *It is important to remember that security is critical to the functioning of a well-maintained system. Therefore, plan your firewall configuration to allow access only on those ports essential to business needs.*
    After: *Configure your firewall to open only the ports you need to.*
- **Address the reader in second person ("you"), not "we."**
  - Before: *Next, we'll create a dedicated user for the database instance.*
    After: *Next, you'll create a dedicated user for the database instance.*
- **Use your audience's vocabulary** — match the reader's level; don't over- or under-explain terms they know.
- **Avoid "easy" and "simple"** — they're discouraging when the reader struggles, and they add nothing.
- **No marketing copy** — cut vague intensifiers.
  - Before: *FooBar is a powerful new JavaScript framework that allows you to load complex UIs at lightning speed.*
    After: *FooBar is a JavaScript framework that allows you to load complex UIs more quickly.*

> Note on stage overlap: the last three tone bullets (easy/simple, marketing copy, and the intensifiers in these examples) are also enforced mechanically by the Vale copyedit pass and `AGENTS.md`. In a developmental review, don't raise them as their own findings — but when you rewrite a sentence for a developmental reason, the rewrite should land clean. The parts of this rubric Vale *can't* check — organizing by verb, concrete-vs-cognitive verb choice, step completeness and order, leading with the action — are what this pass is for.

## Final words

- Look for the verbs.
- Focus on what the users want to do.
- Move the verbs up front.
