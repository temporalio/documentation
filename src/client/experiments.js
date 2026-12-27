// Sends Amplitude exposure events for A/B experiments. See readme/EXPERIMENTS.md.
//
// A reader counts as exposed when the experiment's exposureSelector element is
// first at least half visible, not when the page loads: the sidebar category
// can sit below the fold, and on mobile it's inside the closed menu.
//
// The event is Amplitude's `$exposure` with `flag_key` and `variant`, which
// Amplitude stores as `[Experiment] Exposure` and copies to the user property
// `[Experiment] <flag_key>`. It's sent once per variant per browser session,
// and only with analytics consent.

import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import { hasDocsAnalyticsConsent } from '@site/src/utils/analyticsConsent';
import { activeExperiments, experimentName } from '@site/src/experiments/experiments';

const RETRY_MS = 1000;
const MAX_RETRIES = 30;

const pending = new Map();
const sentThisPage = new Set();
const targetNames = new WeakMap();
let observer = null;
let retryTimer = null;
let retries = 0;

function alreadySent(name, variant) {
  try {
    return sessionStorage.getItem(`${name}:exposed`) === variant;
  } catch {
    return sentThisPage.has(name);
  }
}

function markSent(name, variant) {
  sentThisPage.add(name);
  try {
    sessionStorage.setItem(`${name}:exposed`, variant);
  } catch {
    // sessionStorage unavailable: sentThisPage covers this page load.
  }
}

// Amplitude loads through GTM after consent, so it may not exist yet when the
// reader sees the element. Keep exposures pending and retry for a while.
function flush() {
  if (!pending.size || !hasDocsAnalyticsConsent()) return;
  if (!window.amplitude) {
    if (!retryTimer && retries < MAX_RETRIES) {
      retries += 1;
      retryTimer = setTimeout(() => {
        retryTimer = null;
        flush();
      }, RETRY_MS);
    }
    return;
  }
  for (const [name, variant] of pending) {
    try {
      if (!alreadySent(name, variant)) {
        window.amplitude.track('$exposure', { flag_key: name, variant });
        markSent(name, variant);
      }
    } catch {
      // Analytics is best effort.
    }
  }
  pending.clear();
}

function onIntersect(entries) {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    observer.unobserve(entry.target);
    const name = targetNames.get(entry.target);
    const variant = document.documentElement.getAttribute(`data-${name}`);
    if (variant) pending.set(name, variant);
  }
  flush();
}

function observeTargets() {
  if (typeof IntersectionObserver === 'undefined') return;
  for (const experiment of activeExperiments()) {
    const name = experimentName(experiment);
    const variant = document.documentElement.getAttribute(`data-${name}`);
    if (!variant || alreadySent(name, variant)) continue;
    for (const element of document.querySelectorAll(experiment.exposureSelector)) {
      if (targetNames.has(element)) continue;
      observer ??= new IntersectionObserver(onIntersect, { threshold: 0.5 });
      targetNames.set(element, name);
      observer.observe(element);
    }
  }
}

if (ExecutionEnvironment.canUseDOM) {
  window.addEventListener('temporal:consentchange', () => {
    retries = 0;
    flush();
  });
  // The mobile menu renders the sidebar only when it opens.
  document.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('.navbar__toggle')) {
      setTimeout(observeTargets, 300);
    }
  });
}

export function onRouteDidUpdate() {
  if (!ExecutionEnvironment.canUseDOM) return;
  try {
    observeTargets();
    retries = 0;
    flush();
  } catch {
    // Exposure tracking must never break navigation.
  }
}
