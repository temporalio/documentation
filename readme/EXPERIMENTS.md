# A/B experiments

docs.temporal.io can show readers one of several variants of a UI element and measure the difference in Amplitude. The
variant is in place at first paint: there's no flash of the control version and no change after the page loads.

## How it works

Every page is still one static HTML file that the CDN caches for all readers. The variant is applied by CSS keyed off an
attribute on `<html>`:

1. [`middleware.js`](../middleware.js) runs on each full page load. It evaluates the experiment's Amplitude Experiment
   flag and stores the reader's variant in a first-party cookie, `docs-exp-<key>=<variant>`. The cookie holds only the
   variant name, not a visitor identifier, and lasts 90 days. Crawlers, agents, and performance tools get no cookie, so
   they always see control. See [Assignment with Amplitude Experiment](#assignment-with-amplitude-experiment).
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

## Assignment with Amplitude Experiment

The split, the rollout, and the on/off switch live in an Amplitude Experiment flag on the `docs-server` deployment (type
Server, project 653026). Vercel passes that deployment's key to the middleware as `AMPLITUDE_EXPERIMENT_SERVER_KEY`.

[`src/experiments/amplitude.js`](../src/experiments/amplitude.js) uses local evaluation. Each middleware instance
downloads the flag configs once and polls for changes every 30 seconds, so assigning a reader is a hash computed in
memory with no network call. To assign a reader, it evaluates the flag for a random ID that is used once and discarded,
and keeps only the resulting variant. The SDK sends no events to Amplitude; the browser's `$exposure` is the only
experiment event.

On each full page load, the middleware compares the reader's cookie with the flag:

- While the flag serves variants, a reader keeps their variant. A new reader gets the evaluated variant, or `none` when
  the flag doesn't allocate them, which keeps them in control and out of the results.
- When the flag is off, deleted, or rolled out to 0%, the middleware deletes the cookie, so readers return to control.
- When a variant is removed from the flag, readers in it are evaluated again.
- When the flag configs can't be loaded, existing cookies stay and new readers aren't assigned, so they see control. A
  failed download is retried after 60 seconds. The first page load on a new instance waits up to 500 ms for the
  download.

## Run an experiment

1. In Amplitude Experiment, create a flag or experiment with the key `docs-exp-<key>` on the `docs-server` deployment,
   and set Evaluation Mode to Local. The dialog defaults to Remote, and a remote flag isn't in the configs the
   middleware downloads, so the middleware treats it as deleted and assigns nobody. Give it the variant keys you'll list
   in the registry. Bucketing by user ID or device ID both work. Leave it off until you've tested the preview.
2. Add an entry to `EXPERIMENTS` in `src/experiments/experiments.js` with the same variant keys, control first. Set
   `exposureSelector` to the element whose appearance on screen counts as seeing the variant.
3. Give the target element a class if it doesn't have a stable one. A sidebar item takes `className` in `sidebars.js`.
4. Add the variant rules to `src/css/experiments.css` under `html[data-docs-exp-<key>='<variant>']`.
5. Add the experiment to [Current experiments](#current-experiments).
6. After the change deploys, turn the flag on in Amplitude.

## Force a variant

Add `?docs-exp-<key>=<variant>` to any URL. This works whatever the flag says. While the flag serves variants, the
middleware keeps the forced variant in the cookie for later pages; while it's off, the forced variant lasts until the
next full page load. Under `yarn start`, where the middleware doesn't run, the head script writes the cookie instead.
Delete the cookie to be assigned again.

## End an experiment

Turn the flag off in Amplitude. Once each middleware instance polls, the middleware deletes the cookie on each reader's
next full page load, so they return to control. No deploy is needed.

To remove the experiment from the code, set `enabled: false`, which ends it whatever the flag says. Then remove the
entry, its CSS, and the class on the target element, and archive the flag.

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
sees one label. The link's rendered text is empty in that variant, so don't identify clicks by
`[Amplitude] Element Text`. The class in `[Amplitude] Element Hierarchy` matches every click inside the category: the
label, its expand button, and its pages. To count clicks on the label alone, also filter `[Amplitude] Element Href` to
URLs ending in `/encyclopedia`; the breadcrumb link has the same href but not the class. The page title and heading of
`/encyclopedia` don't change, and the category's expand button keeps its "Encyclopedia" ARIA label.
