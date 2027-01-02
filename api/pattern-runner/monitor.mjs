// Scheduled checks for the design-pattern live runner. A private function:
// only Vercel's scheduler can call it (see `schedules` in vercel.json).
//
// - pattern-runner-monitor, every 15 minutes: deletes stopped run sandboxes,
//   stops any that ran past their timeout, and alerts when the hourly
//   counters cross ALERT_THRESHOLDS or a pattern-base sandbox is missing.
// - pattern-runner-probe, daily: runs each allowlisted pattern once, the way a
//   visitor would, and alerts if it doesn't end with the expected status.
//
// See readme/PATTERN-RUNNER.md.

import { handleSchedule } from '@vercel/schedules';
import core from '../_pattern-runner-core.js';
import lib from '../_pattern-runner-lib.js';

const PROBE_TIMEOUT_MS = 150 * 1000;

export const POST = handleSchedule(async (metadata) => {
  if (metadata.name === 'pattern-runner-probe') await probe();
  else await check();
});

function runnable() {
  return Object.entries(lib.PATTERNS).flatMap(([pattern, languages]) =>
    Object.entries(languages).map(([language, { manifest }]) => ({ pattern, language, manifest }))
  );
}

async function check() {
  const started = Date.now();
  const [reaped, state] = await Promise.all([
    core.reap().catch((error) => {
      console.error(`pattern-runner: reap failed: ${error.message}`);
      return { error: error.message };
    }),
    core.readSwitch(),
  ]);

  // A missing base only matters while the runner is on.
  const missingBases = [];
  if (state.enabled) {
    for (const language of new Set(runnable().map((r) => r.language))) {
      if (!(await core.findBase(language))) missingBases.push(language);
    }
  }

  // The previous hour is checked too, so events in its last 15 minutes count.
  // Each alert is sent once per hour, or once per day for daily ones.
  const { hours, day } = await core.readStats();
  const alerts = [];
  hours.forEach(({ key, stats }, i) => {
    const current = i === 0;
    for (const alert of lib.alertsFor({ hour: stats, day: day.stats, missingBases: current ? missingBases : [] })) {
      if (alert.daily && !current) continue;
      alerts.push({ ...alert, window: alert.daily ? day.key : key });
    }
  });
  const sent = await core.sendAlerts(alerts);
  core.logEvent('monitor', {
    ...reaped,
    enabled: state.enabled,
    alerts: sent.map((a) => a.kind),
    ms: Date.now() - started,
  });
}

async function probe() {
  const state = await core.readSwitch();
  if (!state.enabled) {
    core.logEvent('probe_skipped', { reason: state.reason });
    return;
  }
  for (const { pattern, language, manifest } of runnable()) {
    const runId = core.newRunId();
    const started = Date.now();
    if (!(await core.takeSlot(runId))) {
      core.logEvent('probe_skipped', { pattern, language, reason: 'cap' });
      continue;
    }
    let sandboxName;
    let result = null;
    let error;
    try {
      const base = await core.findBase(language);
      if (!base) throw new Error(`no pattern-base sandbox for ${language}`);
      const run = await core.startRun({ runId, base, pattern, language, manifest });
      sandboxName = run.sandbox.name;
      result = await core.waitForResult(run.sandbox, run.cmdId, PROBE_TIMEOUT_MS);
    } catch (e) {
      error = e.message;
    } finally {
      if (sandboxName) await core.deleteRun(sandboxName).catch(() => {});
      await core.releaseSlot(runId).catch(() => {});
    }
    const ok = Boolean(result && result.status === result.expected);
    core.logEvent('probe', {
      pattern,
      language,
      run: runId,
      ok,
      status: result?.status ?? null,
      expected: result?.expected ?? null,
      error,
      ms: Date.now() - started,
    });
    if (!ok) {
      const why =
        error ||
        (result
          ? `it ended ${result.status}, not ${result.expected}`
          : `no result within ${PROBE_TIMEOUT_MS / 1000} s`);
      await core.sendAlerts([
        {
          kind: `probe:${pattern}:${language}`,
          window: lib.statsKeys().day,
          text: `The daily test run of ${pattern} in ${language} failed: ${why}.`,
        },
      ]);
    }
  }
}
