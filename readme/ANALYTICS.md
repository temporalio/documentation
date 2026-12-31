# Amplitude analytics

docs.temporal.io sends events to the **Temporal** Amplitude project (ID `653026`), which it shares with temporal.io and
Temporal Cloud. To limit a chart to the docs site, filter on `[Amplitude] Page Domain` is `docs.temporal.io`.

The site records clicks in two ways:

- **Autocapture.** Amplitude's browser SDK sends `[Amplitude] Element Clicked` for every link and button click. Each event
  carries the element's text, href, and DOM hierarchy. Any `data-amp-track-<name>` attribute on the element arrives as
  the property `[Amplitude] Element Attributes.<name>`.
- **Explicit events.** Code calls `trackEvent()` from `src/utils/analytics.ts`. Use an explicit event when autocapture
  can't identify the action: a keyboard shortcut, an icon-only button, or a control whose result matters more than the
  click itself.

Both kinds of tracking only run when the reader has analytics consent. Amplitude itself loads through Google Tag
Manager (container `GTM-TSXFPF2`), which `static/scripts/googletag.js` starts with the reader's consent state on every
page load.

Check consent with `hasDocsAnalyticsConsent()` from `src/utils/analyticsConsent.js` (`trackEvent()` already does), not
by reading the `consent` cookie alone. In US states with an opt-out privacy law, the consent banner grants analytics by
default but records that only in localStorage. The banner sends the `consent_granted` event that loads Amplitude only
the first time, so `googletag.js` reads the same localStorage record to load Amplitude on return visits.
`googletag.js` can't import the helper, so it repeats the rule. Tests in `src/utils/analyticsConsent.test.js` check
that the two agree.

## Navbar

| What | How it's tracked | Properties |
| ---- | ---------------- | ---------- |
| Navbar links (Home, SDKs, and so on) | `[Amplitude] Element Clicked` | `Element Attributes.nav-item`: the label from `docusaurus.config.js`. `Element Attributes.nav-surface`: `navbar`, `mobile-menu`, or `dropdown` |
| Logo | `[Amplitude] Element Clicked` | `Element Attributes.nav-item`: `Logo` |
| Search | `Docs Search Opened` | `method`: `button` or `shortcut`. `shortcut`: `mod+k` or `/` |
| Theme toggle | `Docs Theme Changed` | `from`, `to`: `light`, `dark`, or `system` |
| Ask AI | `Docs Ask AI Opened` | `surface`: `navbar` or `search`. `widget_loaded` (navbar only): `false` when the Kapa script didn't load. The widget loads on the first Ask AI click, so this event is sent once the load finishes or fails. `query` (search only): the search text |

`nav-item` stays in English when a reader's browser translates the page, so group by it rather than by
`[Amplitude] Element Text`. The attributes are set in `src/components/TemporalNavbarLink.js` and `src/theme/Logo/index.js`.

temporal.io sends its own `Ask AI Opened` and `Ask AI Question Asked` events. The docs event uses a `Docs` prefix so the
two don't mix in charts that don't filter by domain.

## Other events

| Event | Fired from | Properties |
| ----- | ---------- | ---------- |
| `Docs Search Results Shown` | `src/theme/SearchBar/SearchAnalytics.tsx` | Search properties, `selected_sdk_languages`, `docs_results_shown`, `sdk_results_shown`, `sdk_languages_shown`, `promoted_sdk_languages` |
| `Search Result Clicked` | `src/theme/SearchBar/trackSearchEvent.ts` | Search properties, `objectID`, `url`, `result_type`, `sdk_language`, `displayed_position`, `promoted`, `first_click`, `elapsed_ms` |
| `Docs Search SDK Filter Changed` | `src/theme/SearchBar/SearchAnalytics.tsx` | Search properties, `action`, `sdk_language`, `selected_sdk_languages` |
| `Docs Search More SDK Results Clicked` | `src/theme/SearchBar/SearchAnalytics.tsx` | Search properties, `sdk_language`, `action` |
| `Search No Results` | `src/theme/SearchBar/trackSearchEvent.ts` | `query` |
| `Sidebar Collapsed`, `Sidebar Expanded` | `src/theme/DocSidebar/Desktop/CollapseButton`, `src/theme/DocRoot/Layout/Sidebar/ExpandButton` | none |
| `Docs Tab Selected` | `src/theme/Tabs/index.tsx` | `group`: the tab set's `groupId`, such as `python-tool` or `build-tool`, missing when the set has none. `value`, `previous_value`, `url`. Sent only when a reader switches tabs by mouse or keyboard |
| `Docs Page Not Found` | `src/theme/NotFound/Content/index.tsx` | `url`, `referrer`. See [NOT-FOUND-SUGGESTIONS.md](./NOT-FOUND-SUGGESTIONS.md) |
| `Docs 404 Suggestion Followed` | `src/theme/Root.tsx` | `url`, `rank`, `referrer` |
| `Docs Page Feedback`, `Docs Page Feedback Reason` | `src/components/PageFeedback/PageFeedback.tsx` | `rating`, `reason`, `url`. See [FEEDBACK.md](./FEEDBACK.md) |
| `[Amplitude] Element Clicked` on footer social icons | `src/theme/Footer/Copyright/index.tsx` | `Element Attributes.platform` |
| `$exposure` (stored as `[Experiment] Exposure`) | `src/client/experiments.js` | `flag_key`, `variant`. See [EXPERIMENTS.md](./EXPERIMENTS.md) |

### Search properties

Use `search_id` to join results, controls, and clicks. The ID follows same-tab navigation from the modal to the
full search page through **See more** or **See all**. `surface` is `modal` or `page`. `query_kind` is `symbol` for
a qualified name such as `worker.New` and `text` for other searches.

`query_number` advances when a different query settles. `result_set` also advances when a filter change or navigation
to the full search page changes the displayed results. The results event fires after a short pause or when the reader
interacts with the results. It includes zero-result searches. `displayed_position` starts at 1 and follows the order of
docs and SDK result links in the page. `elapsed_ms` measures time from the first query input or filter action.

## Add tracking

- For a link, add a `data-amp-track-<name>` attribute and let autocapture send it.
- For anything else, call `trackEvent('Docs <Thing> <Past-tense verb>', { ... })`. Start new event names with `Docs` so
  they don't collide with events from temporal.io or Temporal Cloud.
- Add the event to the tables on this page.
