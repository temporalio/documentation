---
id: execution-failures
title: Troubleshoot Workflow and Activity execution failures
sidebar_label: Execution failures
description: Diagnose non-determinism errors, oversized payloads, External Storage failures, failing Workflow and Activity code, and Local Activity latency
toc_max_heading_level: 3
tags:
  - Metrics
  - Observability
  - Troubleshooting
---

This guide covers failures that happen while your Workflow and Activity code is running on a Worker: replay mismatches, oversized responses, unhandled exceptions, External Storage failures, and Local Activities that outrun the Workflow Task heartbeat timeout.
It applies to Workers connected to Temporal Cloud and to a self-hosted Temporal Service.

Every section on this page is one of the recommended alerts in [Worker alerting](/best-practices/worker-alerting).
Each one opens with the alert definition, explains what the condition costs you, then walks through triage.
If you got here from a firing alert, the section you landed on is the runbook for it.

For metric definitions, see the [Temporal SDK metrics reference](/references/sdk-metrics).

[`temporal_workflow_task_execution_failed`](/references/sdk-metrics#workflow_task_execution_failed) carries a `failure_reason` tag along with `namespace`, `task_queue`, and `workflow_type`.
The reason decides what the Temporal Service does next: it retries the Workflow Task for every reason except `GrpcMessageTooLarge`, which terminates the Execution on the spot.
Alert on each `failure_reason` separately.

## Non-determinism error {/* #non-determinism-error */}

**Recommended alert:** `temporal_workflow_task_execution_failed` with `failure_reason=NonDeterminismError`
Fires on any occurrence, held for 1m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

Replay produced a different sequence of commands than the one recorded in Event History.
The Worker noticed that the Workflow code it is running no longer matches what the Execution has already done.

**Why it matters.**
Affected Executions stop making progress.
The Temporal Service retries the Workflow Task over and over, loading up your Workflow Workers, and by default those Executions sit in Running status the whole time.
This will not clear up on its own.

**Triage.**

1. **Identify the affected Workflow Executions.** This metric does not carry a Workflow Id. Worker logs record the error with the Workflow Id and Run Id. In the Temporal UI you can also find affected Executions by querying the `TemporalReportedProblems` Search Attribute, which the Temporal Service sets on Executions experiencing repeated Workflow Task failures.
1. **Read the error.** The `WorkflowTaskFailed` event in an affected Execution's Event History contains the message identifying exactly where replay diverged and which command was expected versus produced. This is the most direct signal for root cause.
1. **Determine whether this is a code change or a deploy artifact.** Common causes:
   - A code change added, removed, or reordered commands such as Activity scheduling, Timers, Signals, or Child Workflows, without a versioning guard. Executions that built their History under the old code fail on the new code.
   - A rolling restart with old and new Worker versions briefly running together. Some Executions fail transiently and recover once the rollout completes. If your deploys routinely trigger this alert, lengthen its `for` duration past how long a rollout takes.
   - Changed Activity or Timer parameters in existing Workflow code without versioning.
1. **Roll back if it isn't clearing.** If the errors started after a deploy and aren't going away, roll the Worker back. Affected Executions pick up again on their next Workflow Task retry once compatible code is running. Then add a proper versioning guard before you redeploy. See [Versioning Workflows](/workflow-definition#workflow-versioning) and [Worker Versioning](/production-deployment/worker-deployments/worker-versioning).
1. **Watch Worker pressure.** All those retries add up. Cross-check [Worker Task slots exhausted](/troubleshooting/worker-capacity#worker-task-slots-exhausted) for `worker_type=WorkflowWorker` and [Workflow Task execution latency high](#workflow-task-execution-latency-high). Enough retry volume will saturate your capacity and start hurting healthy Executions on the same Task Queue.

## gRPC message too large {/* #grpc-message-too-large */}

**Recommended alert:** `temporal_workflow_task_execution_failed` with `failure_reason=GrpcMessageTooLarge`
Fires on any occurrence, held for 1m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

The Workflow Task response was bigger than the gRPC message size limit.
The Worker tried `RespondWorkflowTaskCompleted` and something rejected it: the gRPC library on the SDK side, a proxy or load balancer in the path, or the gRPC library on the Temporal Service side when it went to receive.

The Temporal Service never saw that original request, so the SDK follows up with `RespondWorkflowTaskFailed` and cause `WORKFLOW_TASK_FAILED_CAUSE_GRPC_MESSAGE_TOO_LARGE`.
Replay would build the same oversized response every time, so the Service terminates the Workflow Execution instead of retrying it.

For the payload size limits themselves, and for the Activity Task version of this (which retries instead of terminating), see [Troubleshoot the BlobSizeLimitError](/troubleshooting/blob-size-limit-error).

**Why it matters.**
Affected Executions end immediately and permanently, with `TERMINATED` status and no retry.
Whatever work was in progress is gone, and someone has to restart them by hand.

This is the one `failure_reason` on this page that kills Executions instead of retrying them, so give it a short `for` duration.

**Triage.**

1. **Identify the affected Executions.** This metric does not carry a Workflow Id. Check Worker logs for Workflow Ids and Run Ids, then confirm the cause from the `WorkflowTaskFailed` and `WorkflowExecutionTerminated` events in Event History.
1. **Find what is oversized.** The fix depends entirely on which part of the response is too large:
   - **Oversized Activity inputs or outputs.** Move the payload out of band: put it in blob storage and pass a reference through Event History instead. See [External Storage](/external-storage) for the pattern.
   - **Accumulated Signals or Updates.** A large number buffered into a single Workflow Task. Rate-limit senders or batch Signals.
   - **Too many commands in one response.** A Workflow scheduling a very large fan-out of Activities or Child Workflows in a single step. Break the fan-out into smaller batches across multiple Workflow Tasks.
1. **Fix and deploy before restarting anything.** Terminated Executions do not retry. Restarting them before the cause is fixed means hitting the same limit and being terminated again. Once the corrected Worker is deployed and verified, restart the affected Executions from the Temporal UI or CLI.

:::note Self-hosted Temporal Service

Check the Workflow terminate rate on your server dashboard. A spike alongside this metric confirms Executions are being terminated in bulk.

:::

## Request too large {/* #request-too-large */}

**Recommended alert:** `temporal_workflow_task_execution_failed` with `failure_reason=RequestTooLarge`
Fires on any occurrence, held for 1m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

The whole Workflow Task completion was bigger than the Namespace limit on a single `RespondWorkflowTaskCompleted` request.
This is not one oversized Payload, it is the total: every command, Payload, message, and piece of metadata the Worker produced for that one Workflow Task, added together.

Workers that support command pagination split a large completion across several requests, but the recombined size still has to fit the limit.
When it does not, the Worker fails the Workflow Task itself with cause `WORKFLOW_TASK_FAILED_CAUSE_REQUEST_TOO_LARGE` rather than sending pages the Temporal Service is going to reject.

**Why it matters.**
The Temporal Service retries the Workflow Task, so unlike [gRPC message too large](#grpc-message-too-large) the Execution is not terminated.
Replay produces the same oversized completion every time, so affected Executions stop making progress and stay that way until the cause is fixed.
The retries consume Workflow Worker capacity and can start affecting healthy Executions on the same Task Queue.

**Triage.**

1. **Identify the affected Executions.** Find the Workflow Id and Run Id in Worker logs because the metric does not carry a Workflow Id. In the Temporal UI, you can also find affected Executions by querying the `TemporalReportedProblems` Search Attribute, which the Temporal Service sets on Executions experiencing repeated Workflow Task failures.
1. **Find and fix what made the completion large.** The limit applies to the sum. Identify what the Workflow produced in a single step, then change the Workflow to produce less in each Workflow Task:
   - **A large fan-out.** Scheduling many Activities, Child Workflows, or Timers in one Workflow Task can make the completion too large. Break the fan-out into smaller batches across multiple Workflow Tasks.
   - **Accumulated Signals or Updates.** Handling a large number of buffered Signals or Updates in one Workflow Task can make the completion too large. Limit how many senders send at once, or batch their requests.
   - **Large Payloads in aggregate.** Payloads can each be under the Payload limit but make the completion too large when combined. Store the data in [External Storage](/external-storage) and pass a reference through Event History instead.
1. **Check the Namespace limit.** The limit is a Namespace setting on the size of a single Workflow Task completion, separate from the Payload and gRPC message limits. On Temporal Cloud, contact support if the workload legitimately needs a higher limit. Self-hosted operators can adjust it in dynamic config.
1. **Fix and redeploy.** Affected Executions resume on their next Workflow Task retry once the corrected Worker is running. They do not need to be restarted, because they were never terminated.

## Workflow Task execution failures elevated {/* #workflow-task-execution-failures-elevated */}

**Recommended alert:** `temporal_workflow_task_execution_failed` with `failure_reason=WorkflowError`
Fires when the rate goes above 10/s, held for 2m. Routed Warning by default. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

Workflow Tasks are failing steadily from unhandled exceptions and panics in Workflow code that the SDK catches and reports.
`WorkflowError` is the catch-all reason. It covers thread pool exhaustion, unhandled exceptions thrown inside the Workflow function, and Data Converter errors.

**Why it matters.**
The Temporal Service retries the Workflow Task.
If the error is deterministic and shows up on every replay, the Execution is stuck retrying forever, burning Worker capacity and never getting healthy.

At high rates the retry pressure fills up your Workflow Worker slots and starts affecting healthy Executions on the same Task Queue.
Unlike `GrpcMessageTooLarge`, the Temporal Service won't terminate the Execution for you, so this gets worse the longer you leave it.

**Triage.**

1. **Identify the affected Executions.** This metric does not carry a Workflow Id. Worker logs carry the Workflow Id, Run Id, and full stack trace. The `WorkflowTaskFailed` event in Event History carries the error message and type. The `workflow_type` tag on the metric narrows which Workflow is failing.
1. **Determine which failure mode this is.** `WorkflowError` covers several:
   - **Thread pool exhaustion (Java SDK).** A `RejectedExecutionException` from a saturated Workflow thread pool. `setMaxWorkflowThreadCount` on `WorkerFactoryOptions` is too low for the number of concurrent Executions, so new Workflow Tasks get rejected before they run. Raise the thread count, and think about whether the Worker pool needs to scale out too.
   - **Unhandled exception in Workflow code.** A bug or an unexpected condition throws. If it reproduces on every replay, the Execution is stuck. The `WorkflowTaskFailed` event names the error.
   - **Data Converter error.** Something failed serializing or deserializing Workflow inputs, outputs, or Memo fields. Check your [Data Converter](/dataconversion) and [Payload Codec](/payload-codec) configuration.
1. **Check Worker thread and slot pressure.** Cross-check [Worker Task slots exhausted](/troubleshooting/worker-capacity#worker-task-slots-exhausted) for `worker_type=WorkflowWorker`. Slot exhaustion and thread pool exhaustion tend to show up together under load, and a CPU-starved Worker is slower to finish Workflow Tasks, which makes both worse.
1. **Fix and redeploy.** Affected Executions resume on their next Workflow Task retry once compatible code is running.

## Workflow Task execution latency high {/* #workflow-task-execution-latency-high */}

**Recommended alert:** [`temporal_workflow_task_execution_latency`](/references/sdk-metrics#workflow_task_execution_latency), tagged `namespace`, `task_queue`, and `workflow_type`
Fires when p99 goes above 10s, held for 5m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

Workflow Tasks are taking too long to execute on the Worker.
The default Workflow Task timeout is 10 seconds, so at or above that value the Temporal Service is actively timing out Workflow Tasks.

A batch workload where Workflow Tasks routinely run long can sit above this threshold all day without anything being wrong.
Set the threshold from your own observed p99, and only treat the default as meaningful if your Workflows are latency-sensitive.

**Why it matters.**
The Temporal Service writes `WorkflowTaskTimedOut` events to Event History and reschedules timed-out Tasks on the normal Task Queue.
Each timeout forces a [Sticky Execution](/sticky-execution) cache eviction on the Worker holding the Execution, so the next Workflow Task for it requires a full cold replay.

If you run [Local Activities](/local-activity), a Workflow Task timeout causes them to re-execute from scratch on the retried Task, because their results are not checkpointed between Workflow Task heartbeats.
Non-idempotent Local Activities produce duplicate side effects with real business impact.

At scale this compounds: more timeouts cause more cold replays, cold replays drive latency higher, and higher latency causes more timeouts.

**Triage.**

1. **Check replay latency.** Look at [`temporal_workflow_task_replay_latency`](/references/sdk-metrics#workflow_task_replay_latency). If it is high, the time is going into re-running Event History rather than into new commands. Large histories, a slow Data Converter during replay, or a high cache eviction rate forcing cold replays are the usual culprits.
1. **Check the Sticky Execution cache.** A high forced-eviction rate causes a cold replay on every Workflow Task. See [Sticky cache holding zero entries under load](/troubleshooting/worker-capacity#sticky-cache-holding-zero-entries-under-load).
1. **Check Worker CPU.** If replay latency is normal but execution latency is high, the time is going into new command execution. High CPU slows all code on the Worker.
1. **Check for blocking Workflow code.** Workflow code must not perform blocking I/O, heavy computation, or synchronous non-Temporal calls. Any blocking call holds the Task slot and inflates this metric. In the Python SDK, verify that no `async def` Workflow code is blocking the event loop.
1. **Check for throttling on respond operations.** See [RESOURCE_EXHAUSTED on respond operations](/troubleshooting/request-failures#resource_exhausted-on-respond-operations). The SDK holds the slot until the respond call succeeds, which inflates this metric even when your Workflow code finished quickly.

## Activity execution failures elevated {/* #activity-execution-failures-elevated */}

**Recommended alert:** [`temporal_activity_execution_failed`](/references/sdk-metrics#activity_execution_failed) with `failure_reason=ActivityError`, tagged `activity_type`
Fires when the rate goes above 10/s, held for 2m. Routed Warning by default. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

Activities are failing outright at a sustained rate: returning failures, not timing out.

Filter on `failure_reason=ActivityError` so this alert tracks Activity code and its dependencies.
The other reasons on this metric have their own alerts and triage: [Activity Payloads too large](#activity-payloads-too-large) and [External Storage failures](#external-storage-failures).

`ApplicationFailure` instances marked with category `BENIGN` don't increment this counter, so how well this metric tracks only the unexpected failures depends on how consistently your application marks the expected ones.

**Why it matters.**
A high failure rate means a burst of retry Tasks.
If your Workers can't keep up with the retry volume, the Activity Task backlog grows. See [Activity schedule-to-start latency elevated](/troubleshooting/worker-capacity#activity-schedule-to-start-latency-elevated).
At scale, sustained retry bursts put real pressure on Task matching and the database underneath.

**Triage.**

1. **Identify which Activity is failing.** The `activity_type` tag narrows it down. Worker logs for that type carry the error messages, stack traces, and associated Workflow Ids.
1. **Work out whether this is transient or a bug.** A downstream outage, a network partition, or a database timeout will recover on its own, so watch whether the rate falls. A code bug won't.
1. **Check downstream service health.** A struggling dependency is a common cause of sustained failure bursts. If it is throttling you, check that your [Retry Policy](/encyclopedia/retry-policies) has sensible backoff. Without it, your retries pile more pressure onto something that is already overloaded.
1. **Check schedule-to-start latency.** A growing retry backlog shows up as elevated [Activity schedule-to-start latency](/troubleshooting/worker-capacity#activity-schedule-to-start-latency-elevated) even after the failure rate drops.
1. **Mark expected failures as benign.** If your design fails Activities on purpose, as polling patterns, Saga compensations, and flow control through exceptions all do, mark those `ApplicationFailure` instances with category `BENIGN`. That keeps them out of this metric and lets the alert track only the failures you didn't expect, without tuning a threshold per `activity_type`. Check that your SDK version supports the category before you rely on it.

One caveat: internal failures increment this counter no matter what category you set. Those are things like a context propagation error or a context timeout, rather than an Activity returning a failure.

## Activity Payloads too large {/* #activity-payloads-too-large */}

**Recommended alert:** [`temporal_activity_execution_failed`](/references/sdk-metrics#activity_execution_failed) with `failure_reason=PayloadsTooLarge`, tagged `activity_type`
Fires on any occurrence, held for 1m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

A Payload in the Activity Task response was bigger than the Namespace Payload size limit.
The Worker failed the Activity Task itself rather than send a completion the Temporal Service was going to reject, so the Activity fails with an explicit error instead of timing out silently.

The Worker marks this failure retryable on purpose: the point of catching it on the Worker is to turn something the Temporal Service would hard-fail into an Activity failure you can fix and redeploy past.

For the limits themselves and the ways to stay under them, see [Troubleshoot the BlobSizeLimitError](/troubleshooting/blob-size-limit-error#payload-size-limit).

**Why it matters.**
The Activity retries under its Retry Policy and produces the same oversized result every time, so it cannot succeed until the code changes.
The Workflow Execution stays blocked on that Activity until its schedule-to-close timeout expires, and each attempt is wasted work on a Worker.
This will not clear up on its own, which is why it is worth alerting on any occurrence rather than on a rate.

**Triage.**

1. **Identify which Activity is oversized.** The `activity_type` tag narrows it down. Worker logs for that type record the size and the limit that was exceeded.
1. **Find which Payload is too large.** Usually the Activity result. Large collections, embedded files, and full API responses returned verbatim are the common causes.
1. **Move the Payload out of band.** Store it and return a reference instead, using [External Storage](/external-storage) or a custom [Payload Codec](/payload-codec). Compression buys headroom but does not remove the ceiling.
1. **Deploy the fix.** Because the failure is retryable, affected Activities succeed on their next attempt once the corrected Worker is running, as long as the Workflow has not already hit its schedule-to-close timeout.

## External Storage failures {/* #external-storage-failures */}

**Recommended alert:** [`temporal_workflow_task_execution_failed`](/references/sdk-metrics#workflow_task_execution_failed) and [`temporal_activity_execution_failed`](/references/sdk-metrics#activity_execution_failed) with `failure_reason=ExternalStorageError`. Tag the Activity alert with `activity_type`.
Fires on any occurrence, held for 1m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

A Worker couldn't store or retrieve a Payload through [External Storage](/external-storage).
Either the storage driver returned an error, or the Worker couldn't read a Payload reference because it lacks the storage driver or the Payload Codec that the writer used.
A failed Workflow Task records the cause `WORKFLOW_TASK_FAILED_CAUSE_EXTERNAL_STORAGE_FAILURE` on its `WorkflowTaskFailed` Event.

:::note SDK versions

The following SDK versions report `ExternalStorageError`:

- Go SDK 1.53.0+
- Java SDK 1.42.0+
- Python SDK 1.38.0+
- TypeScript SDK 1.28.0+
- .NET SDK 1.22.0+
- Ruby SDK 1.12.0+
- Rust SDK 1.2.0+

Earlier versions count these failures as `WorkflowError` or `ActivityError`, and earlier Java SDK versions don't count Activity storage failures at all.

:::

**Why it matters.**
While storage is failing, every Task that stores or retrieves an offloaded Payload fails, and the Executions that depend on those Payloads stop making progress.
The Temporal Service retries the Workflow Tasks, and Activities retry under their [Retry Policy](/encyclopedia/retry-policies), so affected Executions recover on their own once the backend is reachable again.
A configuration problem, such as missing credentials, a wrong bucket, or a Worker without External Storage, doesn't clear until you fix it.
An Activity that runs out of retry attempts or reaches its schedule-to-close timeout fails, and the Workflow receives the error.

**Triage.**

1. **Identify the affected Executions.** Find the Workflow ID and Run ID in Worker logs because the metric does not carry a Workflow ID. The `workflow_type` and `activity_type` tags narrow which Workflow or Activity is failing. For Workflow Tasks, you can also query the `TemporalReportedProblems` Search Attribute in the Temporal UI.
1. **Read the storage error.** The `WorkflowTaskFailed` Event, the Activity failure, and the Worker logs carry the error that the storage driver returned, such as an authentication failure, a missing object, or a timeout.
1. **Check that every Worker has External Storage configured.** If the error carries the code `TMPRL1105`, a Worker received a Payload reference without the storage driver that can retrieve it. Configure the same External Storage drivers on every Worker that polls the Task Queue, and finish any rollout that left some Workers without them.
1. **Check that every Worker has the writer's Payload Codec.** If the error carries the code `TMPRL1106`, the Worker couldn't decode a Payload reference that the writer encoded with its [Payload Codec](/payload-codec). Configure the same Payload Codec and key material on the Worker as on the Client or Worker that wrote the Payload.
1. **Check that the storage backend is reachable from your Workers.** Confirm the Workers' credentials, permissions, and network path to the backend, and check the provider for an outage or throttling.
1. **Check whether stored Payloads expired.** A retrieval that fails because the object no longer exists usually means a lifecycle rule deleted it while the Workflow Execution still needed it. These Executions can't recover unless you restore the object. Set the rule's expiry longer than your longest Workflow Run Timeout plus the Namespace Retention Period. See [Lifecycle management](/external-storage#lifecycle).
1. **Fix the backend or the configuration.** Affected Executions resume on their next Task retry and don't need to be restarted.

## Unregistered Activity invocation {/* #unregistered-activity-invocation */}

**Recommended alert:** [`temporal_unregistered_activity_invocation`](/references/sdk-metrics#unregistered_activity_invocation), tagged `activity_type`, `task_queue`, and `workflow_type`
Fires on any occurrence, held for 1m. Routed Critical by default. Go SDK only. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

A Workflow scheduled an Activity that the Worker polling that Task Queue has no registered implementation for.

This metric is emitted by the Go SDK only.

**Why it matters.**
The Activity can't run. It keeps getting retried against a Worker that has no implementation for it, until the Activity's `scheduleToClose` timeout expires, or forever if you haven't set one. Meanwhile the Workflow Execution waiting on it goes nowhere.

This is nearly always a deployment mistake rather than a runtime condition: Workflow code scheduling an Activity that the deployed Worker doesn't register. It won't fix itself.

**Triage.**

1. **Identify the Activity and the Task Queue.** The `activity_type` and `task_queue` tags name both. The `workflow_type` tag identifies which Workflow is scheduling it.
1. **Check whether the Activity is registered on the right Worker.** Confirm the Worker polling that Task Queue registers that Activity type. A common cause is registering the Activity on a Worker polling a different Task Queue.
1. **Check for a partial rollout.** If Workflow code that schedules a new Activity deployed ahead of the Worker that implements it, some Workers will be running without the registration. Complete the rollout.
1. **Check for a renamed Activity.** Changing an Activity's registered name while Executions are in flight leaves those Executions scheduling the old name. Register both names until the in-flight Executions drain, or use a versioning guard.

## Local Activity latency exceeds the heartbeat timeout {/* #local-activity-latency-exceeds-the-heartbeat-timeout */}

**Recommended alert:** [`temporal_local_activity_execution_latency`](/references/sdk-metrics#local_activity_execution_latency), tagged `activity_type`
Fires when p99 goes above 30m, held for 5m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#execution-failures).

A [Local Activity](/local-activity) is running past the Workflow Task heartbeat timeout, which defaults to 30 minutes.

### How Workflow Task heartbeating works {/* #how-workflow-task-heartbeating-works */}

A Local Activity executes inside the Workflow Task rather than as a separately scheduled Activity Task.
That means the Workflow Task stays open for as long as the Local Activity runs, which would normally exceed the Workflow Task timeout.

To keep the Task alive, the SDK sends Workflow Task heartbeats: repeated `RespondWorkflowTaskCompleted` calls that tell the Temporal Service work is still going and ask for more time.
The Service goes along with this up to the Workflow Task heartbeat timeout.
After that it times the Task out and reschedules it on the normal Task Queue.

Local Activities cannot heartbeat individually the way regular Activities can, and their results are not recorded in Event History between Workflow Task heartbeats.
So when the Task is rescheduled, every Local Activity in it runs again from the beginning.

**Why it matters.**
When the Temporal Service times out the heartbeating Workflow Task, the Local Activity re-executes from scratch.
A non-idempotent Local Activity produces duplicate side effects with real business impact.

Any pending Signals, Updates, or other events are delayed until the retried Workflow Task completes, so end-to-end Execution latency rises significantly.

The Local Activity also occupies an executor slot for its entire duration.
Several in this state at once can occupy every available slot, blocking new Local Activities from starting.
See [LocalActivityWorker slots](/troubleshooting/worker-capacity#localactivityworker-slots).

Local Activities are designed for short, fast operations.
A single attempt running for 30 minutes is a design problem, not a tuning problem.

**Triage.**

1. **Identify the affected Local Activity.** The `activity_type` tag narrows it down. Worker logs for that type show what it is doing, how long individual attempts run, and the associated Workflow Ids.
1. **Find what it is blocked on.** A Local Activity running this long is nearly always stuck on a downstream call: a slow service, a slow query, or a network call with a very generous timeout. Fix the dependency, or shorten that timeout so the Local Activity fails fast instead of hanging.
1. **Check whether a retry chain is accumulating.** A high failure rate paired with an aggressive Retry Policy can push total elapsed time past the heartbeat timeout even when every individual attempt is short. Check [`temporal_local_activity_execution_failed`](/references/sdk-metrics#local_activity_execution_failed) for the same `activity_type`, and fix the underlying failure first.
1. **Check whether timeouts have already happened.** By the time this fires, the Temporal Service may have timed out heartbeating Workflow Tasks already. Look for timeout errors in Worker logs and `WorkflowTaskTimedOut` events in Event History. If they are there, your Local Activities have already run twice, so check whether they are idempotent and clean up any duplicate side effects.
1. **Fix the design.** If the work genuinely takes this long, convert it to a regular Activity with heartbeating, which is the correct primitive for long-running work. If it must stay a Local Activity, set a `scheduleToCloseTimeout` below the Workflow Task heartbeat timeout so it fails with a timeout error the Workflow can handle, rather than having the entire Workflow Task re-executed.
