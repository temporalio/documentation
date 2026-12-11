// Harness-owned checker for fixtures/typescript-order-approval.mdx.
//
// Runs twice around the guide's CLI approval in Step 7:
//   ts-node src/check.ts before   ORDER-3 waits, and the validator rejects a non-approver
//   ts-node src/check.ts after    ORDER-3 ships, and ORDER-2 failed without retrying the charge

import { ApplicationFailure } from '@temporalio/client';
import { expectFailure, report, runCheck, waitForQuery } from './guide-check';
import { approveUpdate, getStatusQuery } from './workflows';

const phase = process.argv[2];

runCheck(async (client) => {
  const order3 = client.workflow.getHandle('ORDER-3');

  if (phase === 'before') {
    const status = await waitForQuery(order3, getStatusQuery, (s) => s === 'AWAITING_APPROVAL');
    report('ORDER-3 waiting', { status });

    const rejected = await order3.executeUpdate(approveUpdate, { args: ['intern'] }).then(
      () => false,
      () => true
    );
    report('ORDER-3 update from intern', { rejected, status: await order3.query(getStatusQuery) });
    return;
  }

  if (phase === 'after') {
    report('ORDER-3 result', { message: await order3.result(), status: await order3.query(getStatusQuery) });

    const cause = await expectFailure(client.workflow.getHandle('ORDER-2'));
    const failure = cause instanceof ApplicationFailure ? cause : undefined;
    report('ORDER-2 failure', { type: failure?.type, nonRetryable: failure?.nonRetryable });
    return;
  }

  throw new Error(`unknown phase: ${phase} (use before or after)`);
});
