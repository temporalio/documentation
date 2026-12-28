// Experiment flag state from Amplitude Experiment, for middleware.js. Server
// only: the client bundle must not import this file. See readme/EXPERIMENTS.md.
//
// Local evaluation: the SDK downloads the flag configs for the docs-server
// deployment once per middleware instance, then polls for changes. Assigning
// a reader is a hash computed in memory, with no network call per request.
//
// Each evaluation buckets a fresh random ID that is used once and discarded,
// so the reader's cookie holds only the variant. The ID goes in both user_id
// and device_id because the flag may bucket by either; a missing bucketing
// value would give every reader the default variant.
//
// The SDK sends no events: assignment and exposure tracking stay off, and the
// browser sends `$exposure` itself (src/client/experiments.js).

const { randomUUID } = require('node:crypto');
const { Experiment, LogLevel } = require('@amplitude/experiment-node-server');
const { experimentName } = require('./experiments');

const POLLING_INTERVAL_MS = 30_000;
// After a failed download, page loads skip Amplitude for this long instead of
// each waiting on a new attempt.
const RETRY_AFTER_FAILURE_MS = 60_000;

/**
 * The variants a flag config can currently serve, limited to `known`.
 * A flag that is missing, deactivated, or rolled out to 0% serves none.
 */
function servableVariants(flag, known) {
  if (!flag || !Array.isArray(flag.segments)) return [];
  const servable = new Set();
  for (const segment of flag.segments) {
    // A segment serves its own variant (usually `off`) to readers outside
    // every allocation, and to everyone when it has no bucket.
    if (segment.variant) servable.add(segment.variant);
    if (!segment.bucket) continue;
    for (const allocation of segment.bucket.allocations || []) {
      if (!(allocation.range[1] > allocation.range[0])) continue;
      for (const distribution of allocation.distributions || []) {
        if (distribution.range[1] > distribution.range[0]) servable.add(distribution.variant);
      }
    }
  }
  return known.filter((name) => servable.has(name) && flag.variants && flag.variants[name]);
}

/**
 * Turns a started local evaluation client into the flagState function that
 * experimentCookies takes.
 */
function flagStatesFromClient(client) {
  const flags = client.cache.getAllCached();
  return (experiment) => {
    const key = experimentName(experiment);
    const variants = servableVariants(flags[key], experiment.variants);
    return {
      available: true,
      variants,
      assign: () => {
        const id = randomUUID();
        const result = client.evaluateV2({ user_id: id, device_id: id }, [key])[key];
        return result && variants.includes(result.key) ? result.key : null;
      },
    };
  };
}

let client = null;
let started = false;
let starting = null;
let startingSince = 0;
let failedAt = -Infinity;

/**
 * Returns the flagState function, or null when flag configs aren't loaded:
 * no deployment key, Amplitude unreachable, or the first download still
 * running. Only page loads in the first timeoutMs of a download wait for it.
 * After a failure, the next attempt is RETRY_AFTER_FAILURE_MS later.
 */
async function loadFlagStates({ deploymentKey, timeoutMs, now = Date.now }) {
  if (!deploymentKey) return null;
  if (started) return flagStatesFromClient(client);
  if (!starting) {
    if (now() - failedAt < RETRY_AFTER_FAILURE_MS) return null;
    // The SDK's own error logs repeat a stack trace per attempt; log once here.
    client ??= Experiment.initializeLocal(deploymentKey, {
      flagConfigPollingIntervalMillis: POLLING_INTERVAL_MS,
      logLevel: LogLevel.Disable,
    });
    startingSince = now();
    starting = client
      .start()
      .then(() => {
        started = true;
      })
      .catch((error) => {
        failedAt = now();
        console.error(`[experiments] Amplitude flag configs failed to load: ${error && error.message}`);
      })
      .finally(() => {
        starting = null;
      });
  }
  const remaining = startingSince + timeoutMs - now();
  if (remaining > 0) {
    let timer;
    await Promise.race([starting, new Promise((resolve) => (timer = setTimeout(resolve, remaining)))]);
    clearTimeout(timer);
  }
  return started ? flagStatesFromClient(client) : null;
}

module.exports = { flagStatesFromClient, loadFlagStates, servableVariants };
