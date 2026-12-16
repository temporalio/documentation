# A/B experiments

docs.temporal.io can show readers one of several variants of a UI element and measure the difference in Amplitude. The
variant is in place at first paint: there's no flash of the control version and no change after the page loads.

## How it works

Every page is still one static HTML file that the CDN caches for all readers. The variant is applied by CSS keyed off an
attribute on `<html>`:

1. [`middleware.js`](../middleware.js) runs on each full page load. A reader with no assignment gets a weighted random
   variant in a first-party cookie, `docs-exp-<key>=<variant>`. The cookie holds only the variant name, not a visitor
   identifier, and lasts 90 days. Crawlers, agents, and performance tools get no cookie, so they always see control.
2. A synchronous inline `<head>` script, generated from the registry by `headScript()`, copies the cookie onto `<html>`
   as `data-docs-exp-<key>="<variant>"`. It runs before the body is parsed, so the browser never paints the page without
   the attribute.
3. [`src/css/experiments.css`](../src/css/experiments.css) styles the variant. Control needs no rules. React renders the
   same markup for every reader, so hydration never disagrees with the server HTML.
4. [`src/client/experiments.js`](../src/client/experiments.js) sends Amplitude's `$exposure` event the first time the
   experiment's element is at least half visible. Amplitude stores it as `[Experiment] Exposure` with
   `[Experiment] Flag Key` and `[Experiment] Variant`, and sets the user property `[Experiment] docs-exp-<key>`, so
   later events from that reader can be split by variant. The event is sent once per variant per browser session, and
   only with analytics consent.

The registry in [`src/experiments/experiments.js`](../src/experiments/experiments.js) drives all four. The cookie, query
parameter, `<html>` attribute, and Amplitude flag key all use the same name, `docs-exp-<key>`.

Because the variant comes from CSS, an experiment can change anything CSS can: hide or show an element, swap a short
label with `content`, or restyle something. To test different components, render every variant and hide the others with
CSS. An experiment can't change server-rendered text that search engines index, such as a page title or headings,
because every reader gets the same HTML.

## Run an experiment

1. Add an entry to `EXPERIMENTS` in `src/experiments/experiments.js`. List control first. Set `exposureSelector` to the
   element whose appearance on screen counts as seeing the variant.
2. Give the target element a class if it doesn't have a stable one. A sidebar item takes `className` in `sidebars.js`.
3. Add the variant rules to `src/css/experiments.css` under `html[data-docs-exp-<key>='<variant>']`.
4. Add the experiment to [Current experiments](#current-experiments).

## Force a variant

Add `?docs-exp-<key>=<variant>` to any URL. The middleware stores it in the cookie, so it sticks for later pages. Under
`yarn start`, where the middleware doesn't run, the head script writes the cookie instead. Delete the cookie to be
assigned again.

## End an experiment

Set `enabled: false` and deploy. Nobody is assigned, the head script ignores the cookie, and the middleware deletes the
cookie on each reader's next full page load. Then remove the entry, its CSS, and the class on the target element.

## Measure in Amplitude

In project 653026, filter `[Experiment] Exposure` on `[Experiment] Flag Key` = `docs-exp-<key>`. Compare variants on a
metric event that happens after exposure, split or filtered by the user property `[Experiment] docs-exp-<key>`.

Only readers with analytics consent send events, so the results cover that population. Expect noise from people who
force a variant while testing.

## Current experiments

| Key                | Variants                                                                                                   | Exposure                                    | Metric                                                                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sidebar-concepts` | `encyclopedia` (control), `concepts`: the Encyclopedia sidebar category and its breadcrumb read "Concepts" | The category link in the sidebar is visible | `[Amplitude] Element Clicked` where `[Amplitude] Element Hierarchy` contains `docs-exp-sidebar-concepts`: clicks on the category or any page in it |

In the `concepts` variant the DOM text stays "Encyclopedia" and CSS draws "Concepts" in its place, so search indexing
sees one label. The link's rendered text is empty in that variant, so identify clicks by the class in
`[Amplitude] Element Hierarchy` or by `[Amplitude] Element Href`, not by `[Amplitude] Element Text`. The page title and
heading of `/encyclopedia` don't change, and the category's expand button keeps its "Encyclopedia" ARIA label.
