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
| Ask AI | `Docs Ask AI Opened` | `surface`: `navbar`, `search`, or `home` (the `/home-next` prototype). `widget_loaded` (navbar and home): `false` when the Kapa script didn't load. The widget loads on first use, so the navbar and home events are sent once the load finishes or fails. `query` (search and home): the question. `source` (home only): `input` or `suggestion`. Everywhere except docs.temporal.io, `/home-next` answers on the page instead and sends the `Docs Home Answer` events below |

`nav-item` stays in English when a reader's browser translates the page, so group by it rather than by
`[Amplitude] Element Text`. The attributes are set in `src/components/TemporalNavbarLink.js` and `src/theme/Logo/index.js`.

temporal.io sends its own `Ask AI Opened` and `Ask AI Question Asked` events. The docs event uses a `Docs` prefix so the
two don't mix in charts that don't filter by domain.

## Other events

| Event | Fired from | Properties |
| ----- | ---------- | ---------- |
| `Search Result Clicked` | `src/theme/SearchBar/trackSearchEvent.ts`; `src/pages/home-next.tsx` | `objectID`, `url`. From `/home-next` also `surface: home` and `position`; that page sends no Algolia Insights click |
| `Search No Results` | `src/theme/SearchBar/trackSearchEvent.ts`; `src/pages/home-next.tsx` | `query`. From `/home-next` also `surface: home` and `sdk`, sent once per query per page view |
| `Docs Home Search Submitted` | `src/pages/home-next.tsx` | `query`, `sdk` (the chosen SDK id, or null) |
| `Docs Home Answer Requested` | `src/pages/home-next.tsx` | `query`, `source` (`input`, `suggestion`, or `follow-up`), `sdk`, `followup` (whether it continued a conversation). See [HOME-CHAT.md](./HOME-CHAT.md) |
| `Docs Home Answer Finished` | `src/pages/home-next.tsx` | `outcome`: `done`, `error` (the endpoint sent an error event: Kapa stopped or the answer broke off), `cut-off` (the stream closed with no `done` or `error` event), `http-<status>`, `network`, or `cancelled` (the reader asked something else or closed the answer). `followup`, `source_count`, `duration_ms` |
| `Docs Home Answer Source Clicked` | `src/pages/home-next.tsx` | `url`, `position` in the source list, `turn` in the conversation |
| `Docs Home Answer Rated` | `src/pages/home-next.tsx` | `reaction` (`upvote` or `downvote`), `question_answer_id`, which matches the answer in Kapa, and `saved`: whether Kapa accepted the rating |
| `Sidebar Collapsed`, `Sidebar Expanded` | `src/theme/DocSidebar/Desktop/CollapseButton`, `src/theme/DocRoot/Layout/Sidebar/ExpandButton` | none |
| `Docs Page Not Found` | `src/theme/NotFound/Content/index.tsx` | `url`, `referrer`. See [NOT-FOUND-SUGGESTIONS.md](./NOT-FOUND-SUGGESTIONS.md) |
| `Docs 404 Suggestion Followed` | `src/theme/Root.tsx` | `url`, `rank`, `referrer` |
| `Docs Page Feedback`, `Docs Page Feedback Reason` | `src/components/PageFeedback/PageFeedback.tsx` | `rating`, `reason`, `url`. See [FEEDBACK.md](./FEEDBACK.md) |
| `[Amplitude] Element Clicked` on footer social icons | `src/theme/Footer/Copyright/index.tsx` | `Element Attributes.platform` |

## Home page prototype (`/home-next`)

`src/pages/home-next.tsx` is an internal prototype, not linked from the site. Its links and buttons, except search
results, carry two attributes, so autocapture can tell them apart without relying on translated link text:

| Attribute | Values |
| --------- | ------ |
| `Element Attributes.home-section` | `search`, `answer`, `sdk-picker`, `path-new`, `path-build`, `path-production`, `most-read`, `recent-updates`, `community` |
| `Element Attributes.home-item` | A stable name for the control: an SDK id, a feature name (`stage:<feature>` for its release stage tag), a page path, or a short key such as `search`, `ask`, `suggested-question`, `quickstart`, or `changelog`. The `answer` section uses `follow-up`, `close`, `source`, `upvote`, and `downvote` |

Search results send `Search Result Clicked` instead. The events the page sends are in the tables above.

## Add tracking

- For a link, add a `data-amp-track-<name>` attribute and let autocapture send it.
- For anything else, call `trackEvent('Docs <Thing> <Past-tense verb>', { ... })`. Start new event names with `Docs` so
  they don't collide with events from temporal.io or Temporal Cloud.
- Add the event to the tables on this page.
