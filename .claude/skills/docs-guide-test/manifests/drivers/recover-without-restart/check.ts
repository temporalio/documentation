// Harness-owned checker for docs/guides/recover-without-restart.mdx.
//
// The guide's own client (src/client.ts) only starts four Workflows and exits.
// The guide then claims what happens to each one; this script checks those
// claims against the running Workflows, using the guide's own Signal and
// Query definitions. Run after src/client.ts. Not part of the guide.

import { listWorkflowIds, report, runCheck, waitForQuery } from './guide-check';
import { getStateQuery, retrySignal } from './workflows';

runCheck(async (client) => {
  const pausedAt = (activity?: string) => (s: { status: string; failedActivity: string }) =>
    s.status === 'PENDING_FIX' && (activity === undefined || s.failedActivity === activity);

  // Claim: LOAN-001 completes without pausing because all data is valid.
  const loan1 = await client.workflow.getHandle('LOAN-001').result();
  report('LOAN-001 result', { status: loan1.status, fixes: loan1.fixHistory.length });

  // Claims: LOAN-002 pauses at runCreditCheck, LOAN-003 at orderAppraisal,
  // LOAN-009 at verifyIncome.
  for (const id of ['LOAN-002', 'LOAN-003', 'LOAN-009']) {
    const state = await waitForQuery(client.workflow.getHandle(id), getStateQuery, pausedAt());
    report(`${id} paused`, { status: state.status, failedActivity: state.failedActivity });
    if (id === 'LOAN-009') {
      // Claim: the getState Query for LOAN-009 returns the state the guide shows.
      report('LOAN-009 state', {
        completed: state.completedActivities.length,
        fixes: state.fixHistory.length,
        message: state.failureMessage,
      });
    }
  }

  // Claim: a List Filter on the custom Search Attributes finds every
  // application blocked on a credit check.
  const blocked = await listWorkflowIds(
    client,
    `LoanStatus = 'PENDING_FIX' AND FailedActivity = 'runCreditCheck'`,
    'LOAN-002'
  );
  console.log(`visibility PENDING_FIX runCreditCheck: ${blocked.join(',')}`);

  // Claims: a corrective Signal resumes the Workflow at the failed step, and
  // a duplicate Signal with the same id is dropped.
  const loan2 = client.workflow.getHandle('LOAN-002');
  const fix = { key: 'ssn' as const, value: '222-33-4444', id: 'fix-loan-002-ssn' };
  await loan2.signal(retrySignal, fix);
  await loan2.signal(retrySignal, fix);
  const result2 = await loan2.result();
  report('LOAN-002 result', {
    status: result2.status,
    fixes: result2.fixHistory.length,
    completed: result2.completedActivities,
  });

  // Claim (Step 10, web service API): fixing LOAN-003's address lets it reach
  // CLOSED. The fix endpoint forwards { key, value } as this Signal does.
  const loan3 = client.workflow.getHandle('LOAN-003');
  await loan3.signal(retrySignal, { key: 'propertyAddress', value: '789 Pine Rd, Springfield' });
  const result3 = await loan3.result();
  report('LOAN-003 result', { status: result3.status, fixes: result3.fixHistory.length });

  // Claim (Steps 10 and 11): after the employer fix, LOAN-009 has completed
  // verifyIncome and is blocked at runCreditCheck, as the sample output shows.
  const loan9 = client.workflow.getHandle('LOAN-009');
  await loan9.signal(retrySignal, { key: 'employerName', value: 'Acme Corp' });
  const after = await waitForQuery(loan9, getStateQuery, pausedAt('runCreditCheck'));
  report('LOAN-009 after employer fix', {
    status: after.status,
    failedActivity: after.failedActivity,
    completed: after.completedActivities,
    fixes: after.fixHistory.length,
  });

  // Claim (Step 11): the three remaining corrections, sent one at a time,
  // let LOAN-009 close.
  await loan9.signal(retrySignal, { key: 'ssn', value: '555-66-7777', id: 'fix-loan-009-ssn' });
  await waitForQuery(loan9, getStateQuery, pausedAt('orderAppraisal'));
  await loan9.signal(retrySignal, {
    key: 'propertyAddress',
    value: '321 Birch Ln, Springfield',
    id: 'fix-loan-009-address',
  });
  await waitForQuery(loan9, getStateQuery, pausedAt('underwrite'));
  await loan9.signal(retrySignal, { key: 'downPayment', value: '450000', id: 'fix-loan-009-down-payment' });
  const result9 = await loan9.result();
  report('LOAN-009 result', { status: result9.status, fixes: result9.fixHistory.length });
});
