---
id: worker-capacity
title: Troubleshoot Worker capacity
sidebar_label: Worker capacity
description: Diagnose exhausted Task slots, disconnected pollers, Task backlog, and Sticky Execution cache problems
toc_max_heading_level: 3
tags:
  - Metrics
  - Observability
  - Troubleshooting
  - Workers
---

This guide covers what to do when your Workers stop keeping up with their Task Queues: slots that never free up, pollers that quit polling, Tasks sitting in the queue, and a [Sticky Execution](/sticky-execution) cache that isn't earning its keep.
It applies to Workers connected to Temporal Cloud and to a self-hosted Temporal Service.

Every section on this page is one of the recommended alerts in [Worker alerting](/best-practices/worker-alerting).
Each one opens with the alert definition, explains what the condition costs you, then walks through triage.
If you got here from a firing alert, the section you landed on is the runbook for it.

For Worker sizing and tuning, see [Worker performance](/develop/worker-performance) and [Worker deployment and performance](/best-practices/worker).
To see how Slot, Poller, and cache limits produce these symptoms, try the [Worker tuning simulator](/demos/worker-tuning-simulator).

These failure modes are chained together.
Slots fill up, polling stops, Tasks pile up, completions go to zero.
When several fire at once, don't treat them as separate problems. Work backward to the earliest link in the chain.

## Worker Task slots exhausted {/* #worker-task-slots-exhausted */}

**Recommended alert:** [`temporal_worker_task_slots_available`](/references/sdk-metrics#worker_task_slots_available), tagged `worker_type`
Fires when the gauge reaches 0, held for 2m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#worker-capacity).

Every Task execution slot for this `worker_type` and Task Queue is occupied, so no new Tasks can be picked up.
The SDK blocks before issuing its next poll until a slot is released.

:::note

This metric reports meaningful values only with fixed-size slot suppliers.
It can't be used with resource-based slot suppliers. See [Slot availability metrics](/develop/worker-performance/metrics#slot-availability-metrics).
If your Workers use resource-based tuning, skip this section and let [Workflow Task schedule-to-start latency elevated](#workflow-task-schedule-to-start-latency-elevated) tell you when capacity is short.

:::

**Why it matters.**
Slots stay occupied because the Tasks already holding them aren't finishing.
Until they do, schedule-to-start latency climbs. In the Go and Java SDKs, [`temporal_num_pollers`](/references/sdk-metrics#num_pollers) also drops to zero, because both block on getting a slot before they bump the poller gauge.

What this costs you and how you fix it both depend on `worker_type`, so check that tag on the firing alert.
The values are `WorkflowWorker`, `ActivityWorker`, and `LocalActivityWorker`.

### WorkflowWorker slots {/* #workflowworker-slots */}

1. **Check Workflow Task execution latency.** Sustained high [`temporal_workflow_task_execution_latency`](/references/sdk-metrics#workflow_task_execution_latency) confirms something is holding slots. See [Workflow Task execution latency high](/troubleshooting/execution-failures#workflow-task-execution-latency-high).
1. **Check Worker CPU.** High CPU slows Workflow Task execution directly and keeps slots occupied longer.
1. **Check for blocking calls in Workflow code.** A slot is held until the Workflow Task completes. Blocking I/O, heavy computation, or synchronous non-Temporal API calls inside a Workflow hold the slot far longer than expected. In the Python SDK, verify that no `async def` Workflow code is blocking the event loop.
1. **Check for throttling on respond operations.** See [RESOURCE_EXHAUSTED on respond operations](/troubleshooting/request-failures#resource_exhausted-on-respond-operations). Slots aren't released until the respond call succeeds.

To recover immediately, scale out Workflow Worker pods or raise the maximum concurrent Workflow Task execution size in your Worker options.

### ActivityWorker slots {/* #activityworker-slots */}

1. **Check Activity execution latency.** Sustained high [`temporal_activity_execution_latency`](/references/sdk-metrics#activity_execution_latency) for the affected `activity_type` confirms Activities are holding slots longer than expected.
1. **Check Worker CPU.** High CPU slows Activity execution directly.
1. **Check what the Activities are waiting on.** If slots are exhausted because Activities are blocked on a downstream service, raising the slot count increases pressure on that service and makes the problem worse. Investigate the dependency before scaling concurrency.
1. **Check for throttling on respond operations.** See [RESOURCE_EXHAUSTED on respond operations](/troubleshooting/request-failures#resource_exhausted-on-respond-operations).

To recover immediately, scale out Activity Worker pods or raise the maximum concurrent Activity execution size. Confirm a downstream dependency isn't the real constraint first, or you will just push harder on something that is already struggling.

### LocalActivityWorker slots {/* #localactivityworker-slots */}

[Local Activities](/local-activity) run inside the Workflow Task execution loop, so a blocked slot holds up the whole Workflow Task.
The SDK keeps the Task alive by sending repeated Workflow Task heartbeats.
If that goes on past the Workflow Task heartbeat timeout, 30 minutes by default, the Temporal Service times the Task out and reschedules it, and every Local Activity in it runs again from the start.

1. **Check what the Local Activities are waiting on.** The cause is almost always Local Activity code that is blocking and not returning. Check Worker logs for the affected `activity_type`. If it calls a downstream service, check whether that service is slow or throttling.
1. **Check Worker CPU.**
1. **Check the Local Activity latency alert.** See [Local Activity latency exceeds the heartbeat timeout](/troubleshooting/execution-failures#local-activity-latency-exceeds-the-heartbeat-timeout). If that is firing too, you are close to the heartbeat timeout or already past it, and re-execution has started.

## All pollers disconnected {/* #all-pollers-disconnected */}

**Recommended alert:** [`temporal_num_pollers`](/references/sdk-metrics#num_pollers), tagged `poller_type` and `task_queue`
Fires when the gauge reaches 0, held for 5m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#worker-capacity).

No active pollers remain for this poller type and Task Queue.
Workers have stopped polling entirely and Tasks are accumulating with nothing to process them.

:::note

This metric is tagged `poller_type`, not `worker_type`.
The values are `workflow_task`, `workflow_sticky_task`, `activity_task`, and `nexus_task`.
Alert on each poller type your Workers use, and note that a Worker with an active Sticky Execution cache reports `workflow_sticky_task` alongside `workflow_task`.

:::

**Why it matters.**
Workflow and Activity Tasks accumulate on the Temporal Service.
At scale this grows into a large backlog that puts pressure on Task matching and persistence.
Depending on your Workflow and Activity timeouts, Executions begin timing out while waiting for Tasks to be processed.

**Triage.**

1. **Check whether Worker processes are running.** Look at pod status, restart counts, and logs. A crash, an eviction, or an OOM kill is the most common cause by a wide margin.
1. **Rule out scale-down.** If you autoscale Workers or scale to zero on an idle Task Queue, a zero poller count is expected. Confirm against your scaling events before investigating further.
1. **Check whether slots are exhausted.** See [Worker Task slots exhausted](#worker-task-slots-exhausted) for the same Task Queue. Because the Go and Java SDKs block on slot acquisition before incrementing the poller gauge, exhausted slots drive this gauge to zero as a symptom. If both are firing, fix the slots first.
1. **Check for authentication failures.** Expired or revoked credentials are a common cause of pollers disconnecting. Check Worker logs for authentication errors and verify certificate or API key expiry.
1. **Check for INTERNAL errors.** See [UNIMPLEMENTED or INTERNAL from the Temporal Service](/troubleshooting/request-failures#unimplemented-or-internal-from-the-temporal-service). Sustained INTERNAL errors make Workers back off until they stop polling altogether.

:::note Self-hosted Temporal Service

Cross-check the server-side concurrent poller count for this Task Queue.
If it has also dropped, Workers have fully disconnected from the Service's perspective.
For authentication failures, check unauthorized request counts and authorization system failures.
A non-zero authorization system failure count means the auth plugin itself is broken, which is a bigger problem than an expired credential.

:::

## Task completions dropped to zero {/* #task-completions-dropped-to-zero */}

**Recommended alert:** [`temporal_request`](/references/sdk-metrics#request) on `RespondWorkflowTaskCompleted` or `RespondActivityTaskCompleted`
Fires when the rate reaches 0 while the Task Queue still has demand, held for 5m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#worker-capacity).

The SDK only bumps this counter after a response succeeds, so a zero rate means nothing is landing.

**Check for demand before you act on this one.**
A zero rate looks the same whether your Workers are broken or the Task Queue is quiet: outside business hours, or a batch workload between runs, zero is the correct answer.
The metric is tagged `namespace` and `operation`, not `task_queue`, so you can't narrow it to one Task Queue on its own either.

Look for a non-zero Workflow or Activity start rate, a growing Task backlog, or schedule-to-start latency climbing.
If none of those are there, nothing is waiting to be completed and the metric is telling you the truth.

**Why it matters.**
When there is demand and Workflow Task completions are still zero, your Workflow Executions aren't moving.
Signals, Updates, Timers, and Activity results accumulate in Event History with nothing processing them.

No Activity Task completions means Workflows waiting on Activity results are stalled.
Activities start timing out against their `scheduleToClose` timeouts and the Temporal Service retries them within the Retry Policy, but with no Workers completing anything the retries just pile up alongside the originals.

**Triage.**

1. **Confirm there is demand.** Check the Workflow and Activity start rate, or the Task backlog on the Task Queue. If neither shows demand, the Task Queue is idle and no further action is needed.
1. **Check whether polling also stopped.** Look at [`temporal_num_pollers`](/references/sdk-metrics#num_pollers) for the relevant `poller_type`. If pollers are at zero too, your Workers are down entirely. Go to [All pollers disconnected](#all-pollers-disconnected).
1. **Check whether Workers are failing Tasks instead of completing them.** If polling is active but completions are zero, check [`temporal_workflow_task_execution_failed`](/references/sdk-metrics#workflow_task_execution_failed). Workers may be failing every Task. See [Non-determinism error](/troubleshooting/execution-failures#non-determinism-error), [gRPC message too large](/troubleshooting/execution-failures#grpc-message-too-large), and [External Storage failures](/troubleshooting/execution-failures#external-storage-failures).
1. **Check Task slots.** See [Worker Task slots exhausted](#worker-task-slots-exhausted). If every slot is occupied, no new Tasks are picked up or completed.
1. **Check for throttling on respond operations.** See [RESOURCE_EXHAUSTED on respond operations](/troubleshooting/request-failures#resource_exhausted-on-respond-operations). Sustained throttling suppresses this counter directly, since the SDK only counts responses that succeeded.
1. **Check schedule-to-start latency.** See [Workflow Task schedule-to-start latency elevated](#workflow-task-schedule-to-start-latency-elevated). If Tasks are not being dispatched, completions drop to zero even with healthy Workers.
1. **For Activity completions, check Workflow Task health first.** Activity completions drop to zero when no new Activities are being scheduled, which happens when Workflow Tasks are not completing. Rule out the Workflow Task side before investigating Activity Workers.

:::note Self-hosted Temporal Service

Check overall cluster health: service errors by Namespace, persistence availability, and resource-exhausted counts by cause.

:::

## Workflow Task schedule-to-start latency elevated {/* #workflow-task-schedule-to-start-latency-elevated */}

**Recommended alert:** [`temporal_workflow_task_schedule_to_start_latency`](/references/sdk-metrics#workflow_task_schedule_to_start_latency), tagged `namespace` and `task_queue`
Two alerts at different thresholds. One fires when p99 goes above 5s, the other above 30m. Both held for 5m and routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#worker-capacity).

Workflow Tasks are sitting in the queue before a Worker picks them up.
Alert at two levels: a lower threshold that catches meaningful delay, and a much higher one that catches a stalled Task Queue.

Two other pages give thresholds for this metric, for different purposes.
[Performance bottlenecks](/troubleshooting/performance-bottlenecks#temporal_workflow_task_schedule_to_start_latency-spike) treats P95 above one second as worth a look. Use that number when you are tuning Worker capacity, not when you are deciding whether to page someone.
[Worker health](/cloud/worker-health#schedule-to-start-latency) supplies ready-made Prometheus queries for both this metric and the Activity equivalent.
The thresholds on this page are set higher because they are meant to page someone.

**Why it matters.**
Schedule-to-start latency adds directly to Workflow end-to-end latency.
Every second a Task waits is a second added to how long your Workflows take.
High schedule-to-start latency can also delay Queries and Updates. See [How Queries and Updates reach a Worker](/sending-messages#message-delivery-latency).

Past roughly the Workflow Task heartbeat timeout, Executions are effectively stalled rather than slow: anything waiting on a Workflow Task is making no progress at all.
At scale a large Task backlog accumulates, putting significant pressure on Task matching and the underlying database.
A backlog large enough can affect an entire self-hosted cluster, not just the affected Namespace and Task Queue.

**Triage.**

1. **Check Worker health.** Confirm Worker processes are running and not restarting. If they are down, bring them back before anything else.
1. **Check poller counts.** Check [`temporal_num_pollers`](/references/sdk-metrics#num_pollers) for `poller_type=workflow_task`. Fewer pollers means fewer Workers competing for Tasks, which raises this metric directly. See [All pollers disconnected](#all-pollers-disconnected).
1. **Check Task slots.** See [Worker Task slots exhausted](#worker-task-slots-exhausted). With every slot occupied the SDK blocks before its next poll, so the effective poll rate drops.
1. **Check for throttling on poll operations.** See [RESOURCE_EXHAUSTED on poll operations](/troubleshooting/request-failures#resource_exhausted-on-poll-operations). Throttled Workers back off and poll less often.
1. **Scale out if the backlog is real.** If Workers are healthy and slots are free but latency stays high, your Worker pool is too small for current throughput. Scale horizontally, and expect latency to stay high for a while afterward. The backlog you already built up has to drain first.

:::note Self-hosted Temporal Service

Check the approximate Task backlog in the Matching Service section of your server dashboard.
A growing backlog confirms Tasks are arriving faster than Workers pick them up.
Then check the server-side concurrent poller count for this Task Queue to see whether your Worker pool has shrunk.

:::

## Activity schedule-to-start latency elevated {/* #activity-schedule-to-start-latency-elevated */}

**Recommended alert:** [`temporal_activity_schedule_to_start_latency`](/references/sdk-metrics#activity_schedule_to_start_latency), tagged `namespace` and `task_queue`
Fires when p99 goes above 30m, held for 5m. Routed Critical by default. [Tune the threshold](/best-practices/worker-alerting#worker-capacity).

Activity Tasks are sitting in the queue before a Worker picks them up.

As with the Workflow Task equivalent above, [Performance bottlenecks](/troubleshooting/performance-bottlenecks#temporal_activity_schedule_to_start_latency-spike) gives a lower investigation threshold for this metric, and [Worker health](/cloud/worker-health#schedule-to-start-latency) supplies the Prometheus query.

**Why it matters.**
Any Workflow Execution waiting on an Activity result is stalled for the duration of this latency.
At scale, an Activity Task backlog accumulates and puts pressure on Task matching and the underlying database.

**Triage.**

1. **Check Worker health.** Confirm Activity Worker processes are running and not restarting.
1. **Check poller counts** for `poller_type=activity_task`. See [All pollers disconnected](#all-pollers-disconnected).
1. **Check Task slots** for `worker_type=ActivityWorker`. See [Worker Task slots exhausted](#worker-task-slots-exhausted).
1. **Check for throttling on poll operations.** See [RESOURCE_EXHAUSTED on poll operations](/troubleshooting/request-failures#resource_exhausted-on-poll-operations).
1. **Check the Activity failure rate.** See [Activity execution failures elevated](/troubleshooting/execution-failures#activity-execution-failures-elevated). Lots of failures means lots of retry Tasks, which grow the backlog and hold this latency up even after you have restored Worker capacity.
1. **Check for Task Queue rate limits.** A low `TaskQueueActivitiesPerSecond` caps how fast Activities are dispatched regardless of Worker capacity. See [Performance bottlenecks](/troubleshooting/performance-bottlenecks).

:::note Self-hosted Temporal Service

Check the approximate Task backlog and the server-side concurrent poller count for this Task Queue, as in the Workflow Task section above.

:::

## Sticky cache holding zero entries under load {/* #sticky-cache-holding-zero-entries-under-load */}

**Recommended alert:** [`temporal_sticky_cache_size`](/references/sdk-metrics#sticky_cache_size)
Fires when the gauge reaches 0 while the Worker is processing Workflow Tasks, held for 15m. Routed Warning by default. [Tune the threshold](/best-practices/worker-alerting#worker-capacity).

This gauge tells you how many Workflow Executions the Worker is holding in its [Sticky Execution](/sticky-execution) cache right now.
It is not the configured cache size.

**Zero is normal on an idle Worker.**
A Worker that isn't processing Workflow Tasks has nothing to cache, and a low-volume Task Queue can sit at zero for hours.
Alert on this gauge by itself and you will get paged for Workers that are doing nothing wrong.

What you actually want to catch is zero occupancy while the Worker is working.
Pair the gauge with a non-zero Workflow Task rate on the same Worker and give it a long `for` duration.
High [`temporal_workflow_task_replay_latency`](/references/sdk-metrics#workflow_task_replay_latency) or a high [`temporal_sticky_cache_miss`](/references/sdk-metrics#sticky_cache_miss) rate will confirm it: both mean Workflow Tasks are replaying from history instead of picking up where they left off.

Tag coverage is patchy, so there is a limit to how tightly you can scope this alert. Only the TypeScript and Java SDKs emit `namespace`, and only TypeScript emits `task_queue`.

**Why it matters.**
With nothing in the cache, every Workflow Task pulls all the History pages from the Temporal Service and re-runs every command from the beginning.
Each one costs you what a cache miss costs.

At any real scale that means sustained load on the Temporal Service and higher Workflow Task execution latency for every Execution on the Worker.
See [Workflow Task execution latency high](/troubleshooting/execution-failures#workflow-task-execution-latency-high).

**Triage.**

1. **Confirm the Worker is actually processing Workflow Tasks.** If the Workflow Task rate is zero, the Worker is idle and there is nothing to fix.
1. **Check whether the cache is disabled by configuration.** A cache size of zero in Worker options means no Execution is ever cached:
   - **Go SDK:** `worker.SetStickyWorkflowCacheSize(int)` sets the size, defaulting to 10,000. Passing `0` turns the cache off completely, so restore a non-zero value. Call it before any Worker starts; the cache is shared across every Worker in the process.
   - **Java SDK:** `WorkerFactoryOptions.Builder.setWorkflowCacheSize(int)` sets the size, defaulting to 600. Passing `0` resets it to the default instead of disabling it, and a negative value is rejected outright, so you can't reach a zero-size cache this way. Check `setMaxWorkflowThreadCount(int)` instead. A thread pool set too low starves Workflow execution and the cache never gets used properly.
1. **Check the eviction rate.** If the cache is configured correctly but occupancy stays at zero, entries are being evicted as fast as they go in. Check [`temporal_sticky_cache_total_forced_eviction`](/references/sdk-metrics#sticky_cache_total_forced_eviction). A high rate points at either a cache too small for the number of concurrent Executions on that Worker, or repeated Workflow Task timeouts forcing evictions.
1. **Verify the fix.** After redeploying, `temporal_sticky_cache_size` should climb from zero under load, and [`temporal_workflow_task_execution_latency`](/references/sdk-metrics#workflow_task_execution_latency) should fall as cold replays are replaced by cache hits.

:::note Self-hosted Temporal Service

Check persistence latency filtered to `GetWorkflowExecution`. Sustained high latency there confirms the Temporal Service is straining under all the repeated History reads.

:::
