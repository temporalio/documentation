// Harness-owned checker for docs/guides/recover-without-restart.mdx.
//
// The guide's own commands do the work: its client starts four Workflows, and
// its CLI, curl, and Query blocks send the fixes. This script only reads state
// between those commands, so the run can check what the guide claims happened.
// Not part of the guide.
//
//   ts-node src/check.ts paused   after Step 9: who paused where
//   ts-node src/check.ts fixed    after Step 10: the three fixes took effect
//   ts-node src/check.ts closed   after Step 11: LOAN-009 closes

import { listWorkflowIds, report, runCheck, waitForQuery } from './guide-check';
import { getStateQuery } from './workflows';

const phase = process.argv[2];

runCheck(async (client) => {
  const pausedAt = (activity?: string) => (s: { status: string; failedActivity: string }) =>
    s.status === 'PENDING_FIX' && (activity === undefined || s.failedActivity === activity);

  if (phase === 'paused') {
    // Claim: LOAN-001 completes without pausing because all data is valid.
    const loan1 = await client.workflow.getHandle('LOAN-001').result();
    report('LOAN-001 result', { status: loan1.status, fixes: loan1.fixHistory.length });

    // Claims: LOAN-002 pauses at runCreditCheck, LOAN-003 at orderAppraisal,
    // LOAN-009 at verifyIncome.
    for (const id of ['LOAN-002', 'LOAN-003', 'LOAN-009']) {
      const state = await waitForQuery(client.workflow.getHandle(id), getStateQuery, pausedAt());
      report(`${id} paused`, { status: state.status, failedActivity: state.failedActivity });
    }

    // Claim: a List Filter on the custom Search Attributes finds every
    // application blocked on a credit check.
    const blocked = await listWorkflowIds(
      client,
      `LoanStatus = 'PENDING_FIX' AND FailedActivity = 'runCreditCheck'`,
      'LOAN-002'
    );
    console.log(`visibility PENDING_FIX runCreditCheck: ${blocked.join(',')}`);
    return;
  }

  if (phase === 'fixed') {
    // Claims (Step 10): the CLI Signal resumes LOAN-002 at the failed step and
    // the duplicate is dropped; the fix endpoint lets LOAN-003 reach CLOSED.
    const result2 = await client.workflow.getHandle('LOAN-002').result();
    report('LOAN-002 result', {
      status: result2.status,
      fixes: result2.fixHistory.length,
      completed: result2.completedActivities,
    });
    const result3 = await client.workflow.getHandle('LOAN-003').result();
    report('LOAN-003 result', { status: result3.status, fixes: result3.fixHistory.length });

    // Claim (Steps 10 and 11): after the employer fix, LOAN-009 has completed
    // verifyIncome and is blocked at runCreditCheck, as the sample output shows.
    const after = await waitForQuery(
      client.workflow.getHandle('LOAN-009'),
      getStateQuery,
      pausedAt('runCreditCheck')
    );
    report('LOAN-009 after employer fix', {
      status: after.status,
      failedActivity: after.failedActivity,
      completed: after.completedActivities,
      fixes: after.fixHistory.length,
    });
    return;
  }

  if (phase === 'closed') {
    // Claim (Step 11): the three remaining corrections let LOAN-009 close.
    const result9 = await client.workflow.getHandle('LOAN-009').result();
    report('LOAN-009 result', { status: result9.status, fixes: result9.fixHistory.length });
    return;
  }

  throw new Error(`unknown phase ${JSON.stringify(phase)}: use paused, fixed, or closed`);
});
