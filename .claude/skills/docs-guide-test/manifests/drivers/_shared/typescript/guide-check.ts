// Shared helpers for harness-owned TypeScript checkers. Not part of any guide.
//
// Add it to a manifest's driver_files next to the guide's checker:
//
//   "driver_files": {
//     "src/guide-check.ts": "drivers/_shared/typescript/guide-check.ts",
//     "src/check.ts": "drivers/<guide-id>/check.ts"
//   }
//
// A checker then reads as one line per claim:
//
//   import { runCheck, report, waitForQuery } from './guide-check';
//   import { getStateQuery } from './workflows';
//
//   runCheck(async (client) => {
//     const state = await waitForQuery(client.workflow.getHandle('ORDER-1'), getStateQuery,
//       (s) => s.status === 'PAUSED');
//     report('ORDER-1 paused', { status: state.status });
//   });
//
// report() prints `label key=value key=value`, which is the line a manifest
// assertion or a runtime claim's `expect` matches.

import { Client, Connection, QueryDefinition, WorkflowHandle } from '@temporalio/client';

/** Poll `fn` every 500 ms until it returns something other than undefined. Errors count as "not yet". */
export async function waitFor<T>(what: string, fn: () => Promise<T | undefined>, timeoutMs = 30_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await fn().catch(() => undefined);
    if (value !== undefined) return value;
    if (Date.now() > deadline) throw new Error(`timed out after ${timeoutMs} ms waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

/** Query a Workflow until the result satisfies `done`, and return that result. */
export function waitForQuery<R>(
  handle: WorkflowHandle,
  query: QueryDefinition<R, []>,
  done: (result: R) => boolean,
  timeoutMs = 30_000
): Promise<R> {
  return waitFor(
    `${handle.workflowId} to reach the expected state`,
    async () => {
      const result = await handle.query(query);
      return done(result) ? result : undefined;
    },
    timeoutMs
  );
}

/**
 * Workflow IDs that a Visibility list filter returns, sorted. Visibility is
 * eventually consistent, so pass `expect` to wait until that ID shows up.
 */
export async function listWorkflowIds(client: Client, query: string, expect?: string, timeoutMs = 30_000): Promise<string[]> {
  const list = async () => {
    const ids: string[] = [];
    for await (const wf of client.workflow.list({ query })) ids.push(wf.workflowId);
    return ids.sort();
  };
  if (expect === undefined) return list();
  return waitFor(`the list filter to return ${expect}`, async () => {
    const ids = await list();
    return ids.includes(expect) ? ids : undefined;
  }, timeoutMs);
}

/** The innermost cause of an error, such as the ApplicationFailure under a WorkflowFailedError. */
export function rootCause(err: unknown): Error {
  let current = err as Error & { cause?: unknown };
  while (current?.cause instanceof Error) current = current.cause as Error & { cause?: unknown };
  return current;
}

/**
 * Await a Workflow result that should fail, and return the root cause.
 * Throws if the Workflow completes instead, so the checker exits non-zero.
 */
export async function expectFailure(handle: WorkflowHandle): Promise<Error> {
  try {
    await handle.result();
  } catch (err) {
    return rootCause(err);
  }
  throw new Error(`${handle.workflowId} completed, but the guide says it fails`);
}

/** Print `label key=value ...`. Arrays print comma-separated; strings print as is. */
export function report(label: string, fields: Record<string, unknown> = {}): void {
  const parts = Object.entries(fields).map(([key, value]) => {
    const text = Array.isArray(value) ? value.join(',') : typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value);
    return `${key}=${text}`;
  });
  console.log([label, ...parts].join(' '));
}

/**
 * Connect to the harness's dev server, run the checks, and exit non-zero on any
 * error so the harness reports the driver as failed.
 */
export function runCheck(checks: (client: Client) => Promise<void>): void {
  (async () => {
    const connection = await Connection.connect({ address: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233' });
    try {
      await checks(new Client({ connection }));
    } finally {
      await connection.close();
    }
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
