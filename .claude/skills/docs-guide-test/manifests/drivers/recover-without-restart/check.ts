// Harness-owned checker for docs/guides/recover-without-restart.mdx.
//
// The guide's own client (src/client.ts) only starts four Workflows and exits.
// The guide then claims what happens to each one; this script checks those
// claims against the running Workflows, using the guide's own Signal and
// Query definitions. Run after src/client.ts. Not part of the guide.

import { Connection, Client } from '@temporalio/client';
import { getStateQuery, retrySignal } from './workflows';

async function waitFor<T>(what: string, fn: () => Promise<T | undefined>, timeoutMs = 30_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await fn().catch(() => undefined);
    if (value !== undefined) return value;
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

async function run() {
  const connection = await Connection.connect({ address: 'localhost:7233' });
  const client = new Client({ connection });

  // Claim: LOAN-001 completes without pausing because all data is valid.
  const loan1 = await client.workflow.getHandle('LOAN-001').result();
  console.log(`LOAN-001 result status=${loan1.status} fixes=${loan1.fixHistory.length}`);

  // Claims: LOAN-002 pauses at runCreditCheck, LOAN-003 at orderAppraisal,
  // LOAN-009 at verifyIncome.
  for (const id of ['LOAN-002', 'LOAN-003', 'LOAN-009']) {
    const state = await waitFor(`${id} to pause`, async () => {
      const s = await client.workflow.getHandle(id).query(getStateQuery);
      return s.status === 'PENDING_FIX' ? s : undefined;
    });
    console.log(`${id} paused status=${state.status} failedActivity=${state.failedActivity}`);
    if (id === 'LOAN-009') {
      // Claim: the getState Query for LOAN-009 returns the state the guide shows.
      console.log(
        `LOAN-009 state completed=${state.completedActivities.length} fixes=${state.fixHistory.length} ` +
          `message=${state.failureMessage}`
      );
    }
  }

  // Claim: a List Filter on the custom Search Attributes finds every
  // application blocked on a credit check.
  const blocked = await waitFor('Visibility to list LOAN-002', async () => {
    const ids: string[] = [];
    for await (const wf of client.workflow.list({
      query: `LoanStatus = 'PENDING_FIX' AND FailedActivity = 'runCreditCheck'`,
    })) {
      ids.push(wf.workflowId);
    }
    return ids.includes('LOAN-002') ? ids.sort() : undefined;
  });
  console.log(`visibility PENDING_FIX runCreditCheck: ${blocked.join(',')}`);

  // Claims: a corrective Signal resumes the Workflow at the failed step, and
  // a duplicate Signal with the same id is dropped.
  const loan2 = client.workflow.getHandle('LOAN-002');
  const fix = { key: 'ssn' as const, value: '222-33-4444', id: 'fix-loan-002-ssn' };
  await loan2.signal(retrySignal, fix);
  await loan2.signal(retrySignal, fix);
  const result2 = await loan2.result();
  console.log(
    `LOAN-002 result status=${result2.status} fixes=${result2.fixHistory.length} ` +
      `completed=${result2.completedActivities.join(',')}`
  );

  // Claim (Step 10, web service API): fixing LOAN-003's address lets it reach
  // CLOSED. The fix endpoint forwards { key, value } as this Signal does.
  const loan3 = client.workflow.getHandle('LOAN-003');
  await loan3.signal(retrySignal, { key: 'propertyAddress', value: '789 Pine Rd, Springfield' });
  const result3 = await loan3.result();
  console.log(`LOAN-003 result status=${result3.status} fixes=${result3.fixHistory.length}`);

  // Claim (Steps 10 and 11): after the employer fix, LOAN-009 has completed
  // verifyIncome and is blocked at runCreditCheck, as the sample output shows.
  const loan9 = client.workflow.getHandle('LOAN-009');
  const pausedAt = (activity: string) => async () => {
    const s = await loan9.query(getStateQuery);
    return s.status === 'PENDING_FIX' && s.failedActivity === activity ? s : undefined;
  };
  await loan9.signal(retrySignal, { key: 'employerName', value: 'Acme Corp' });
  const after = await waitFor('LOAN-009 to pause at runCreditCheck', pausedAt('runCreditCheck'));
  console.log(
    `LOAN-009 after employer fix status=${after.status} failedActivity=${after.failedActivity} ` +
      `completed=${after.completedActivities.join(',')} fixes=${after.fixHistory.length}`
  );

  // Claim (Step 11): the three remaining corrections, sent one at a time,
  // let LOAN-009 close.
  await loan9.signal(retrySignal, { key: 'ssn', value: '555-66-7777', id: 'fix-loan-009-ssn' });
  await waitFor('LOAN-009 to pause at orderAppraisal', pausedAt('orderAppraisal'));
  await loan9.signal(retrySignal, {
    key: 'propertyAddress',
    value: '321 Birch Ln, Springfield',
    id: 'fix-loan-009-address',
  });
  await waitFor('LOAN-009 to pause at underwrite', pausedAt('underwrite'));
  await loan9.signal(retrySignal, { key: 'downPayment', value: '450000', id: 'fix-loan-009-down-payment' });
  const result9 = await loan9.result();
  console.log(`LOAN-009 result status=${result9.status} fixes=${result9.fixHistory.length}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
