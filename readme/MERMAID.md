# Mermaid diagrams

Guidance for authoring [Mermaid](https://mermaid.js.org) diagrams in this repository.

- [How diagrams are rendered](#how-diagrams-are-rendered)
- [Quick start](#quick-start)
- [Adding color: use classDef, never hardcode hex](#adding-color-use-classdef-never-hardcode-hex)
- [Layout and spacing](#layout-and-spacing)
- [Common pitfalls](#common-pitfalls)
- [Where this lives](#where-this-lives)

## How diagrams are rendered

Write diagrams in Mermaid syntax in a ` ```mermaid ` code block. At build time,
`plugins/pele/remarkPlugin.js` renders each block to SVG with [Pele](https://pele.run), a Mermaid renderer that runs
without a browser. The page ships the finished SVG, so readers download no diagram JavaScript and the diagram appears
with the rest of the page.

Pele draws with CSS variables instead of fixed colors. `src/css/custom.css` maps the site palette onto them, so every
diagram gets brand colors and follows light and dark mode with no per-diagram configuration. Don't use `%%{init}%%` to
set colors or a theme.

Pele supports Mermaid 12.1 syntax, but it lays diagrams out with its own engine. Spacing and edge routing differ from
mermaid.live, so check a new diagram in `yarn start`, not only in a Mermaid editor.

A diagram that Pele can't parse fails the build with its file and line. `yarn lint:mermaid` runs the same check across
`docs/` in a few seconds.

## Quick start

A minimal flowchart and sequence diagram, copyable as a starting point:

````markdown
```mermaid
flowchart TD
    Start([Start]) --> Decision{Condition?}
    Decision -->|Yes| StepA[Do something]
    Decision -->|No| StepB[Do something else]
    StepA --> End([Done])
    StepB --> End
```
````

````markdown
```mermaid
sequenceDiagram
    participant Client
    participant Workflow

    Client->>+Workflow: Start
    Workflow->>Workflow: Process
    Workflow-->>-Client: Result
```
````

Neither needs a `classDef`, a color, or a spacing option.

## Adding color: use classDef, never hardcode hex

To call out specific nodes or subgraphs, such as a success path, a failure branch, or a few parallel categories, use
Mermaid's `classDef` and `class` statements with a class name the site already styles. Don't use `style NodeId
fill:#hex` or a `classDef` with a literal color. A hardcoded color is fixed in the SVG and stays the same in both
themes.

Register the class with no color in it, and let the site's CSS supply the theme-aware colors:

```
classDef success stroke-width:1px
class Step1,Step2 success
```

Both nodes and subgraphs support this (`class SomeSubgraph blue` works the same as `class SomeNode blue`).

Available classes:

| Class | Meaning | Use for |
|---|---|---|
| `success` | Good or completed | A step that succeeded |
| `compensation` | Rollback or cleanup | A saga compensation step |
| `wait` | Pending or waiting | A step blocked on a Signal, Timer, or external event |
| `complete` | Final success | The terminal success state of a flow |
| `fail` | Error or failure | A terminal failure state |
| `highlight` | Emphasis | Something worth calling out that isn't a state |
| `blue`, `amber`, `purple` | No inherent meaning | Distinguishing parallel categories with nothing to do with success or failure, such as resource types or downstream services |

`blue`, `amber`, and `purple` are named for their color, not a state, on purpose. Don't reuse `success` or `fail` for a
categorical distinction because the color looks right; the next person editing the file will read it as a state.

The High Availability diagrams also use `worker`, `app`, `ns`, `down`, `region`, `regiondown`, `env`, `pool`,
`endpoint`, `standby`, `empty`, and `workerhollow`. See `docs/cloud/high-availability/architecture-patterns.mdx`.

To add a class, follow the pattern in `src/css/custom.css` (search for `.pele-node.success`): add `--dp-mermaid-*`
variables for both themes and a rule for `.pele-node.<name>` or `.pele-cluster.<name>`.

## Layout and spacing

Font, node and rank spacing, and curve style are set once in `src/constants/mermaidTheme.js`. Don't set spacing in a
per-diagram `%%{init}%%`; it makes the diagram inconsistent with every other diagram on the site. If text looks
cramped everywhere, change the global settings.

Pele sizes each box from a table of Aeonik character widths, `plugins/pele/font-metrics.json`. If the font files in
`src/fonts/Aeonik` change, regenerate the table with `node scripts/generate-diagram-font-metrics.mjs`.

## Common pitfalls

- **Don't hardcode hex colors.** See [above](#adding-color-use-classdef-never-hardcode-hex).
- **Set `direction` on a subgraph whose nodes have no edges.** Mermaid lays out a subgraph with no edges to the outside
  in the opposite direction to its parent, so in a top-to-bottom flowchart it stacks those nodes vertically. Pele keeps
  the parent's direction and lines them up side by side, which can make the diagram too wide to read. Add `direction LR`
  inside the subgraph to stack its nodes, as `docs/guides/rate-limit-downstream-apis.mdx` does. Mermaid already uses
  that direction there, so the line doesn't change how the diagram looks in a Mermaid editor.
- **Break long sequence diagram messages with `<br/>`.** Pele wraps long flowchart node labels, but not sequence
  diagram messages.
- **HTML in labels is limited to line breaks and basic formatting.** Pele renders `<br/>`, `<b>`, and `<i>`, and drops
  other tags such as `<span class>`, keeping their text.

## Where this lives

- `plugins/pele/remarkPlugin.js`: renders each Mermaid block to SVG during the build.
- `src/constants/mermaidTheme.js`: font, spacing, and curve style.
- `plugins/pele/font-metrics.json`: Aeonik character widths, generated by `scripts/generate-diagram-font-metrics.mjs`.
- `src/css/custom.css` (search for `--mermaid-` and `.pele`): every diagram color, in both themes.
- `src/components/elements/Images/MermaidDiagram.tsx`: shows the SVG on the page with click-to-zoom.
- `scripts/lint-mermaid.mjs`: `yarn lint:mermaid`, the same render check the build runs.
