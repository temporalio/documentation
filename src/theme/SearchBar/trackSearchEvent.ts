import { hasDocsAnalyticsConsent, trackEvent } from '../../utils/analytics';

type SendEvent = (eventType: string, hit: any, eventName: string) => void;

// Fires the same click event to both Algolia insights (via InstantSearch's
// sendEvent, so it carries queryID/position) and Amplitude, so the two
// pipelines stay in sync without duplicating call sites.
export function trackSearchClick(
  sendEvent: SendEvent,
  hit: any,
  extra?: Record<string, unknown>
): void {
  if (!hasDocsAnalyticsConsent()) return;

  const eventName = 'Search Result Clicked';
  sendEvent('click', hit, eventName);
  trackEvent(eventName, { objectID: hit.objectID, url: hit.url, ...extra });
}

// Algolia's own Search Analytics dashboard already computes a no-results
// rate from the raw queries, so this is Amplitude-only — there's no
// objectID for a zero-result search to attach an insights event to.
export function trackNoResults(query: string): void {
  trackEvent('Search No Results', { query });
}
