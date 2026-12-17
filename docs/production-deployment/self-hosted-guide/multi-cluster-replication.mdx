---
id: multi-cluster-replication
title: Self-hosted Multi-Cluster Replication
sidebar_label: Multi-Cluster Replication
description: Multi-Cluster Replication in Temporal ensures asynchronous replication of Workflow Executions from active to passive Clusters for backup and state reconstruction, so you can fail over to a passive Cluster.
slug: /self-hosted-guide/multi-cluster-replication
toc_max_heading_level: 4
tags:
  - Temporal Service
  - Self-hosting
---

Multi-Cluster Replication is a feature which asynchronously replicates Workflow Executions from active Clusters to other passive Clusters, for backup and state reconstruction.
When necessary, for higher availability, Cluster operators can failover to any of the backup Clusters.

Temporal's Multi-Cluster Replication feature is considered **experimental** and not subject to normal [versioning and support policy](/temporal-service/temporal-server#versions-and-support).

When a client connects to a standby Cluster, its requests can be forwarded to the
active Cluster. This is off by default; enable it by setting
[`dcRedirectionPolicy`](/references/service-configuration#dcredirectionpolicy).

When the feature is enabled, Tasks are sent to the Parent Task Queue partition that matches that Namespace, if it exists.

All Visibility APIs can be used against active and standby Clusters.
As a result, [Temporal UI](/web-ui) works with Global Namespaces the same way it works with any other Namespace.
Applications making API calls directly to the Temporal Visibility API continue to work even if a Global Namespace is in standby mode.
However, they might see a lag due to replication delay when querying the Workflow Execution state from a standby Cluster.

## How to prepare for a Namespace failover

Prepare the replication topology and monitor the destination Temporal Service before you start a planned handover.

### Configure compatible shard counts

The History shard counts of connected Temporal Services must be equal or one count must be an integer multiple of
the other. For example, a Temporal Service with 512 History shards can connect to one with 1,024. The server rejects
registration of a remote Temporal Service with an incompatible shard count.

Set [`numHistoryShards`](/references/service-configuration#numhistoryshards) when you first deploy each Temporal Service. You
cannot change it after the Temporal Service has started.

### Configure API forwarding

Use `all-apis-forwarding` on every participating Temporal Service if Clients and Workers can continue connecting to any
frontend after a failover:

```yaml
dcRedirectionPolicy:
  policy: "all-apis-forwarding"
```

This static configuration requires a Temporal Server restart. It forwards Client requests, Worker polls, Activity
heartbeats, and task-completion requests from a passive Temporal Service to the active Temporal Service.

`selected-apis-forwarding` forwards only selected Client APIs. Worker polls, task-completion requests, and Activity
heartbeats require `all-apis-forwarding`. If you use `selected-apis-forwarding`, repoint your Workers and any Clients
that use APIs outside the forwarding policy to the destination frontend as part of the failover.

Keep `system.enableNamespaceNotActiveAutoForwarding` at its default value of `true` for the Namespace on every
Temporal Service. For `all-apis-forwarding`, also keep `system.forceNamespaceSelectedAPIAutoForwarding` at its
default value of `false`. Setting it to `true` restricts the Namespace to the selected APIs.

### Populate a new passive Temporal Service

If you add a passive Temporal Service to an existing Global Namespace, backfill existing Workflow Execution state
before the first failover. The replication stream processes replication tasks from its watermark. The backfill
Workflow scans Visibility to enqueue replication tasks for existing Workflow Executions.
Use `force-replication-v2` on Temporal Server v1.30 and later. On earlier versions that provide the migration Workflow,
use `force-replication`. Set `--address` to the active frontend and pass the Global Namespace name in the input:

```bash
temporal workflow start \
  --address ActiveClusterFrontendAddress \
  --namespace temporal-system \
  --task-queue default-worker-tq \
  --type force-replication-v2 \
  --workflow-id force-replication-YourNamespaceName \
  --input '{"Namespace":"YourNamespaceName","Query":"","ConcurrentActivityCount":5}'
```

Wait for the Workflow to complete and for the destination to process the queued replication tasks before starting a
handover. This example leaves `EnableVerification` unset, so Workflow completion confirms that the Workflow queued
the backfill tasks. After a temporary replication outage, an established stream resumes from its replication
watermark when connectivity returns.

For streaming replication, set `history.EnableReplicationTaskTieredProcessing` to `true` on every Temporal Service
to separate high-priority live traffic from low-priority backfill tasks. If you change this setting, wait for the
replication streams to restart and recover before starting a backfill or handover.

### Check replication health

Do not start a planned handover until the destination Temporal Service is caught up and the replication stream is
making progress. Monitor the following [Temporal Service metrics](/references/service-metrics):

| Metric | Ready-to-handover condition |
| --- | --- |
| `replication_stream_stuck` | No new events. A non-zero rate means a stream stopped making progress. |
| `replication_dlq_enqueue_failed` | No new events. An increase means the server failed to enqueue at least one task on one or more attempts. |
| `replication_tasks_lag` | Low and stable or decreasing on the source Temporal Service. The `ReplicationTaskCleanup` operation reports the gap to the slowest remote reader for each shard. |
| `replication_latency` | Near its healthy baseline on the destination. Rising latency during streaming replication means tasks are taking longer to finish processing. |
| `replication_tasks_recv_backlog` | Low and stable on the destination. With tiered replication, flow control applies its limits per priority. |
| `task_errors_discarded` | No new events on the passive Temporal Service. A discarded standby task can leave a Workflow Execution without a pending task after failover. |

A non-zero `replication_stream_error` rate does not by itself indicate that replication is unhealthy. Connections can
be recycled and re-established while the stream continues to make progress. Evaluate it together with
`replication_stream_stuck`, replication lag, and replication latency.

Keep `history.standbyTaskMissingEventsDiscardDelay` at its default of 15 minutes or higher. A shorter delay makes a
passive Temporal Service discard standby tasks sooner when the Event History they require is delayed. Monitor
`task_errors_discarded` to detect these discards before failover.

### Prepare Schedules

If the Namespace uses [Schedules](/schedule), confirm that `worker.enableScheduler` is `true` on the destination
Temporal Service and that the Worker Service has enough capacity for the Schedule load. Align
`worker.schedulerNamespaceStartWorkflowRPS` between the source and destination so catchup behavior does not change
after failover.

Check that a Schedule's `catchup_window` covers the expected interruption. A Schedule can skip an action when
processing resumes after its catchup window expires. The handover's 30-second cap applies to the drain phase.

## How to fail over a Global Namespace

For a planned failover, run the built-in `namespace-handover-v2` Workflow against the active Temporal Service on
Temporal Server v1.29 and later. On earlier versions that provide the handover Workflow, use `namespace-handover`.
The handover Workflow:

1. Waits for the destination Temporal Service to approach the configured replication-lag thresholds.
2. Puts the Namespace into the `handover` replication state, which pauses Workflow mutations and task processing.
3. Waits for the destination Temporal Service to acknowledge every replication task created before the pause.
4. Makes the destination Temporal Service active and restores the Namespace to the `normal` replication state.

This process creates a brief availability gap while traffic is paused, but it prevents Workflow progress from rolling
back at the cutover. If the destination cannot catch up during the handover timeout, the Workflow restores the `normal`
replication state without changing the active Temporal Service.

Check for running handovers before starting one. The query lists handovers for all Namespaces on the active Temporal
Service. Inspect the Workflow input for each result to see which Namespace it targets:

```bash
temporal workflow list \
  --address ActiveClusterFrontendAddress \
  --namespace temporal-system \
  --query "WorkflowType IN ('namespace-handover', 'namespace-handover-v2') AND ExecutionStatus = 'Running'"
```

If no handover is running for the Global Namespace, start the Workflow in `temporal-system`. Use the same Workflow ID
for each handover of this Namespace so that a second request with that ID fails while a handover is running:

```bash
temporal workflow start \
  --address ActiveClusterFrontendAddress \
  --namespace temporal-system \
  --task-queue default-worker-tq \
  --workflow-id handover-YourNamespaceName \
  --id-conflict-policy Fail \
  --type namespace-handover-v2 \
  --input '{"Namespace":"YourNamespaceName","RemoteCluster":"NewActiveCluster","AllowedLaggingSeconds":10,"AllowedLaggingTasks":500,"HandoverTimeoutSeconds":30}'
```

The input fields have the following behavior:

| Field | Behavior |
| --- | --- |
| `RemoteCluster` | The configured name of the destination Temporal Service. |
| `AllowedLaggingSeconds` | Time-lag tolerance for each shard before the drain. The server clamps the setting to 5–120 seconds. |
| `AllowedLaggingTasks` | Task ID gap tolerance for each shard before the drain. After the destination acknowledges the starting watermark, a shard is ready if either lag measure is within its tolerance. A value of `0` requires a zero Task ID gap for the task-based check. |
| `HandoverTimeoutSeconds` | The time allowed for every shard to drain after writes pause. Set it explicitly. The maximum is 30 seconds. |

Use `temporal workflow result` against the source frontend in `temporal-system` to wait for the handover result. Pass
the Workflow ID and Run ID returned by `temporal workflow start`. Leave the Workflow Run Timeout unset.

During catchup, check that `catchup_ready_shard_count` reaches the source Temporal Service's `numHistoryShards` value.
On v1.32 and later, `catchup_not_ready_shard_count` should fall to zero. During the drain, check that
`handover_ready_shard_count` reaches `numHistoryShards` before the handover timeout.

Do not terminate a handover Workflow. Termination prevents cleanup and can leave the Namespace in the `handover`
replication state with write requests blocked.

### Verify a planned failover

After the handover Workflow completes, describe the Namespace against the source and destination frontends:

```bash
temporal operator namespace describe \
  --address ClusterFrontendAddress \
  --namespace YourNamespaceName
```

The source and destination Temporal Services must report the same new active Temporal Service and a replication state
of `Normal`. Allow time for Namespace metadata to replicate before evaluating the two responses.

Continue monitoring after the change:

- With streaming replication, confirm `replication_tasks_recv` increases on the former active Temporal Service after
  the Namespace processes traffic on the new active Temporal Service. Filter to the replication direction from the
  new active Temporal Service and exclude the `SyncWatermark` operation, which counts acknowledgments. Check that
  `replication_tasks_recv_backlog` and `replication_latency` return to their normal ranges on the receiver.
- With polling replication, confirm `replication_tasks_applied` increases on the former active Temporal Service.
- On the new active Temporal Service, confirm that the shard-level `replication_tasks_lag` returns to its normal range.
- Confirm Workflow Task Schedule-to-Start latency returns to its normal range on the new active Temporal Service.
- Confirm Clients and Workers no longer produce `NamespaceNotActive` or forwarding errors.
- If Clients or Workers still connect to the former active Temporal Service, check that `client_redirection_requests`
  increases for the new active destination and that the `client_redirection_errors` rate returns to normal.
- If the Namespace uses Schedules, run `temporal schedule describe` against the new active Temporal Service and confirm
  that `FutureActionTimes` contains future times and `RecentActions` advances for Schedules with upcoming actions.

If the responses continue to disagree, check Namespace metadata replication before sending another update.

### Force a failover when the active Temporal Service is unavailable

Use a forced failover only when the active Temporal Service cannot complete a handover. Connect Temporal CLI to the
destination Temporal Service and change the active Temporal Service directly:

```bash
temporal operator namespace update \
  --address NewActiveClusterFrontendAddress \
  --namespace YourNamespaceName \
  --active-cluster NewActiveCluster
```

Namespace metadata is stored separately in each Temporal Service and replicated asynchronously. The Temporal Service
that receives the update applies it locally before the other Temporal Services receive it:

- If the destination Temporal Service receives the update, both Temporal Services can temporarily consider the
  Namespace active.
- If the source Temporal Service receives the update, both Temporal Services can temporarily consider the Namespace
  passive.

For this reason, send an emergency failover to the destination when the source is unavailable.

The Namespace cache refresh interval does not add another data-consistency window after a Temporal Service observes the
failover. Tasks record the failover version of the Workflow state that created them. Task processing compares that
version and the Event Id with the current mutable state and rejects a task from a superseded history branch, even if a
local Namespace cache entry is stale.

This task-version check does not make a forced failover lossless. Before the failover metadata reaches the former active
Temporal Service, both Temporal Services can create different history branches. [Conflict
resolution](#conflict-resolution) selects the branch with the highest failover version, which can roll back Workflow
progress that had not replicated.

### Prevent duplicate Activity effects

A forced failover can cause an Activity to execute again. For example, an Activity can complete in the former active
Temporal Service, but its completion Event might not reach the destination before conflict resolution selects the
destination's history branch. The new active Temporal Service then dispatches the Activity again.

Design Activities that create external side effects to be
[idempotent](/best-practices/error-handling#idempotence). Use an idempotency key, a transactional version check, or a
conditional database update so that repeated executions produce one effect. Setting an Activity Retry Policy to one
attempt does not provide exactly-once execution because a Worker can finish the side effect without recording the
completion Event.

Stopping Workers that poll the source Temporal Service is not a correctness mechanism. It can reduce new Activity
starts when the source is reachable, but it cannot cancel side effects that have already started or prevent an Activity
from being dispatched again after history rollback. It also increases the availability gap. Use the handover Workflow
for planned failovers and idempotent Activities for both planned and forced failovers.

#### Namespace versions

A _version_ is a concept in Multi-Cluster Replication that describes the chronological order of events per Namespace.

With Multi-Cluster Replication, all Namespace change events and Workflow Execution History events are replicated asynchronously for high throughput.
This means that data across clusters is **not** strongly consistent.
To guarantee that Namespace data and Workflow Execution data will achieve eventual consistency (especially when there is a data conflict during a failover), a **version** is introduced and attached to Namespaces.
All Workflow Execution History entries generated in a Namespace will also come with the version attached to that Namespace.

All participating Clusters are pre-configured with a unique initial version and a shared version increment:

- `initial version < shared version increment`

When performing failover for a Namespace from one Cluster to another Cluster, the version attached to the Namespace will be changed by the following rule:

- for all versions which follow `version % (shared version increment) == (active cluster's initial version)`, find the smallest version which has `version >= old version in namespace`

When there is a data conflict, a comparison will be made and Workflow Execution History entries with the highest version will be considered the source of truth.

When a cluster is trying to mutate a Workflow Execution History, the version will be checked.
A cluster can mutate a Workflow Execution History only if the following is true:

- The version in the Namespace belongs to this cluster, that is
  `(version in namespace) % (shared version increment) == (this cluster's initial version)`
- The version of this Workflow Execution History's last entry (event) is equal or less than the version in the Namespace, that is
  `(last event's version) <= (version in namespace)`

<details>
    <summary>
    Namespace version change example
    </summary>

Assuming the following scenario:

- Cluster A comes with initial version: 1
- Cluster B comes with initial version: 2
- Shared version increment: 10

T = 0: Namespace α is registered, with active Cluster set to Cluster A

```
namespace α's version is 1
all workflows events generated within this namespace, will come with version 1
```

T = 1: namespace β is registered, with active Cluster set to Cluster B

```
namespace β's version is 2
all workflows events generated within this namespace, will come with version 2
```

T = 2: Namespace α is updated to with active Cluster set to Cluster B

```
namespace α's version is 2
all workflows events generated within this namespace, will come with version 2
```

T = 3: Namespace β is updated to with active Cluster set to Cluster A

```
namespace β's version is 11
all workflows events generated within this namespace, will come with version 11
```

</details>

#### Version history

Version history is a concept which provides a high level summary of version information in regards to Workflow Execution History.

Whenever there is a new Workflow Execution History entry generated, the version from Namespace will be attached.
The Workflow Execution's mutable state will keep track of all history entries (events) and the corresponding version.

<details>
    <summary>
        Version history example (without data conflict)
    </summary>

- Cluster A comes with initial version: 1
- Cluster B comes with initial version: 2
- Shared version increment: 10

T = 0: adding event with event ID == 1 & version == 1

View in both Cluster A & B

```
| -------- | --------------- | --------------- | ------- |
| Events   | Version History |                 |         |
| -------- | --------------- | --------------- | ------- |
| Event ID | Event Version   | Event ID        | Version |
| -------- | -------------   | --------------- | ------- |
| 1        | 1               | 1               | 1       |
| -------- | -------------   | --------------- | ------- |
```

T = 1: adding event with event ID == 2 & version == 1

View in both Cluster A & B

```
| -------- | --------------- | --------------- | ------- |
| Events   | Version History |                 |         |
| -------- | --------------- | --------------- | ------- |
| Event ID | Event Version   | Event ID        | Version |
| -------- | -------------   | --------------- | ------- |
| 1        | 1               | 2               | 1       |
| 2        | 1               |                 |         |
| -------- | -------------   | --------------- | ------- |
```

T = 2: adding event with event ID == 3 & version == 1

View in both Cluster A & B

```
| -------- | --------------- | --------------- | ------- |
| Events   | Version History |                 |         |
| -------- | --------------- | --------------- | ------- |
| Event ID | Event Version   | Event ID        | Version |
| -------- | -------------   | --------------- | ------- |
| 1        | 1               | 3               | 1       |
| 2        | 1               |                 |         |
| 3        | 1               |                 |         |
| -------- | -------------   | --------------- | ------- |
```

T = 3: Namespace failover triggered, Namespace version is now 2
adding event with event ID == 4 & version == 2

View in both Cluster A & B

```
| -------- | --------------- | --------------- | ------- |
| Events   | Version History |                 |         |
| -------- | --------------- | --------------- | ------- |
| Event ID | Event Version   | Event ID        | Version |
| -------- | -------------   | --------------- | ------- |
| 1        | 1               | 3               | 1       |
| 2        | 1               | 4               | 2       |
| 3        | 1               |                 |         |
| 4        | 2               |                 |         |
| -------- | -------------   | --------------- | ------- |
```

T = 4: adding event with event ID == 5 & version == 2

View in both Cluster A & B

```
| -------- | --------------- | --------------- | ------- |
| Events   | Version History |                 |         |
| -------- | --------------- | --------------- | ------- |
| Event ID | Event Version   | Event ID        | Version |
| -------- | -------------   | --------------- | ------- |
| 1        | 1               | 3               | 1       |
| 2        | 1               | 5               | 2       |
| 3        | 1               |                 |         |
| 4        | 2               |                 |         |
| 5        | 2               |                 |         |
| -------- | -------------   | --------------- | ------- |
```

</details>

Since Temporal is AP, during failover (change of active Temporal Cluster Namespace), there can exist cases where more than one Cluster can modify a Workflow Execution, causing divergence of Workflow Execution History. Below shows how the version history will look like under such conditions.

<details>
    <summary>
    Version history example (with data conflict)
    </summary>

Below, shows version history of the same Workflow Execution in 2 different Clusters.

- Cluster A comes with initial version: 1
- Cluster B comes with initial version: 2
- Cluster C comes with initial version: 3
- Shared version increment: 10

T = 0:

View in both Cluster B & C

```
| -------- | --------------- | --------------- | ------- |
| Events   | Version History |                 |         |
| -------- | --------------- | --------------- | ------- |
| Event ID | Event Version   | Event ID        | Version |
| -------- | -------------   | --------------- | ------- |
| 1        | 1               | 2               | 1       |
| 2        | 1               | 3               | 2       |
| 3        | 2               |                 |         |
| -------- | -------------   | --------------- | ------- |
```

T = 1: adding event with event ID == 4 & version == 2 in Cluster B

```
| -------- | --------------- | --------------- | ------- |
| Events   | Version History |                 |         |
| -------- | --------------- | --------------- | ------- |
| Event ID | Event Version   | Event ID        | Version |
| -------- | -------------   | --------------- | ------- |
| 1        | 1               | 2               | 1       |
| 2        | 1               | 4               | 2       |
| 3        | 2               |                 |         |
| 4        | 2               |                 |         |
| -------- | -------------   | --------------- | ------- |
```

T = 1: namespace failover to Cluster C, adding event with event ID == 4 & version == 3 in Cluster C

```
| -------- | --------------- | --------------- | ------- |
| Events   | Version History |                 |         |
| -------- | --------------- | --------------- | ------- |
| Event ID | Event Version   | Event ID        | Version |
| -------- | -------------   | --------------- | ------- |
| 1        | 1               | 2               | 1       |
| 2        | 1               | 3               | 2       |
| 3        | 2               | 4               | 3       |
| 4        | 3               |                 |         |
| -------- | -------------   | --------------- | ------- |
```

T = 2: replication task from Cluster C arrives in Cluster B

Note: below is a tree structure

```
| -------------- | ------------- |
| Events         |               |
| -------------- | ------------- |
| Event ID       | Event Version |
| -------------  | ------------- |
| 1              | 1             |
| 2              | 1             |
| 3              | 2             |
| -------------  | ------------- |
|                |               |
| -------------  | ------------- |
|                |               |
| -------------- | ------------- |  | -------- | ------------- |
| Event ID       | Event Version |  | Event ID | Event Version |
| -------------  | ------------- |  | -------- | ------------- |
| 4              | 2             |  | 4        | 3             |
| -------------- | ------------- |  | -------- | ------------- |

| --------------- | ----------- |
| Version History |              |
| --------------- | ------------ |
| Event ID        | Version      |
| --------------- | ------------ |
| 2               | 1            |
| 3               | 2            |
| --------------- | ------------ |

| -------- | ------- |  | -------- | ------- |
| Event ID | Version |  | Event ID | Version |
| -------- | ------- |  | -------- | ------- |
| 4        | 2       |  | 4        | 3       |
| -------- | ------- |  | -------- | ------- |
```

T = 2: replication task from Cluster B arrives in Cluster C, same as above

</details>

#### Conflict resolution

When a Workflow Execution History diverges, proper conflict resolution is applied.

In Multi-cluster Replication, Workflow Execution History Events are modeled as a tree, as shown in the second example in [Version History](#version-history).

Workflow Execution Histories that diverge will have more than one history branch.
Among all history branches, the history branch with the highest version is considered the `current branch` and the Workflow Execution's mutable state is a summary of the current branch.
Whenever there is a switch between Workflow Execution History branches, a complete rebuild of the Workflow Execution's mutable state will occur.

Temporal Multi-Cluster Replication relies on asynchronous replication of Events across Clusters, so in the case of a failover it is possible to have an Activity Task dispatched again to the newly active Cluster due to a replication task lag.
This also means that whenever a Workflow Execution is updated after a failover by the new Cluster, any previous replication tasks for that Execution cannot be applied.
This results in loss of some progress made by the Workflow Execution in the previous active Cluster.
During such conflict resolution, Temporal re-injects any external Events like Signals in the new Event History before discarding replication tasks.
Even though some progress could roll back during failovers, Temporal provides the guarantee that Workflow Executions won't get stuck and will continue to make forward progress.

Without [all-APIs forwarding](#configure-api-forwarding), a passive Temporal Service doesn't forward Activity Task
completions to the active Temporal Service. An outstanding Activity whose completion never reaches the active Temporal
Service times out according to its Activity timeouts. Configure Activity retries so that a Worker picks up the
Activity again after the failover, as you would after a Worker restart.

#### Zombie Workflows

There is an existing contract that for any Namespace and Workflow Id combination, there can be at most one run (Namespace + Workflow Id + Run Id) open / executing.

Multi-cluster Replication aims to keep the Workflow Execution History as up-to-date as possible among all participating Clusters.

Due to the nature of Multi-cluster Replication (for example, Workflow Execution History events are replicated asynchronously) different Runs (same Namespace and Workflow Id) can arrive at the target Cluster at different times, sometimes out of order, as shown below:

```
+-----------+        +----------------+        +-----------+
| Cluster A |        | Network Layer  |        | Cluster B |
+-----------+        +----------------+        +-----------+
      |                       |                        |
      | Run 1 Replication     |                        |
      |---------------------> |                        |
      |                       |                        |
      | Run 2 Replication     |                        |
      |---------------------> |                        |
      |                       |                        |
      |                       | Run 2 Replication      |
      |                       |--------------------->  |
      |                       |                        |
      |                       | Run 1 Replication      |
      |                       |--------------------->  |
      |                       |                        |
```

Because Run 2 appears in Cluster B first, Run 1 cannot be replicated as "runnable" due to the rule `at most one Run open` (see above), thus the "zombie" Workflow Execution state is introduced.
A "zombie" state is one in which a Workflow Execution which cannot be actively mutated by a Cluster (assuming the corresponding Namespace is active in this Cluster). A zombie Workflow Execution can only be changed by a replication Task.

Run 1 will be replicated similar to Run 2, except when Run 1's execution will become a "zombie" before Run 1 reaches completion.

#### Workflow Task processing

In the context of Multi-cluster Replication, a Workflow Execution's mutable state is an entity which tracks all pending tasks.
Prior to the introduction of Multi-cluster Replication, Workflow Execution History entries (events) are from a single branch, and the Temporal Server will only append new entries (events) to the Workflow Execution History.

After the introduction of Multi-cluster Replication, it is possible that a Workflow Execution can have multiple Workflow Execution History branches.
Tasks generated according to one history branch may become invalidated by switching history branches during conflict resolution.

Example:

T = 0: task A is generated according to Event Id: 4, version: 2

```
| -------- | ------------- |
| Events   |
| -------- | ------------- |
| Event ID | Event Version |
| -------- | ------------- |
| 1        | 1             |
| 2        | 1             |
| 3        | 2             |
| -------- | ------------- |
|          |
|          |
| -------- | ------------- |
| Event ID | Event Version |
| -------- | ------------- |
| 4        | 2             | <-- task A belongs to this event
| -------- | ------------- |
```

T = 1: conflict resolution happens, Workflow Execution's mutable state is rebuilt and history Event Id: 4, version: 3 is written down to persistence

```
| --------- | ------------- |
| Events    |
| --------- | ------------- |
| Event ID  | Event Version |
| --------  | ------------- |
| 1         | 1             |
| 2         | 1             |
| 3         | 2             |
| --------  | ------------- |
|           |
| --------- | ------------- |
|           |                
| --------  | ------------- |                                  | -------- | ------------- |
| Event ID  | Event Version |                                  | Event ID | Event Version |
| --------  | ------------- |                                  | -------- | ------------- |
| 4         | 2             | <-- task A belongs to this event | 4        | 3             | <-- current branch / mutable state
| --------  | ------------- |                                  | -------- | ------------- |
```

T = 2: task A is loaded.

At this time, due to the rebuild of a Workflow Execution's mutable state (conflict resolution), Task A is no longer relevant (Task A's corresponding Event belongs to non-current branch).
Task processing logic will verify both the Event Id and version of the Task against a corresponding Workflow Execution's mutable state, then discard task A.

## How to maintain replicated data

### Delete Workflow Executions

Run explicit Workflow Execution deletes against the active Temporal Service. How that delete reaches passive Temporal
Services depends on the Temporal Server version:

| Temporal Server version | Delete replication behavior |
| --- | --- |
| v1.30 and earlier | Explicit deletes do not replicate. |
| v1.31 | Set `history.enableDeleteWorkflowExecutionReplication` to `true` on each Temporal Service that can become active. The setting only affects new deletes. |
| v1.32 and later | Explicit deletes replicate automatically. The dynamic configuration setting was removed. |

This applies to `DeleteWorkflowExecution`, including the individual deletes performed by a batch delete. Retention
cleanup is not replicated; each Temporal Service deletes closed Workflow Executions according to the replicated
Namespace retention setting. An administrative force delete with `tdbg workflow delete` is also local to the Temporal
Service against which you run it.

When explicit delete replication is unavailable or disabled, a closed Workflow Execution deleted early on the active
Temporal Service can remain on a passive Temporal Service until its own retention cleanup runs. This can make a passive SQL
database temporarily larger than the active database.

### Monitor passive database cleanup

Each Temporal Service independently runs retention cleanup and the History scavenger. Small, stable database-size
differences are expected. Investigate a passive SQL database that continues to grow relative to the active database,
especially when the difference is concentrated in `executions`, `current_executions`, `history_tree`, or
`history_node`.

Monitor the History scavenger with `scavenger_skips`, `scavenger_success`, and `scavenger_errors`. The scavenger skips a
History branch until it is older than `worker.historyScannerDataMinAge`, which defaults to 60 days. If orphaned History
is accumulating after failed deletes, review this setting against your retention and recovery requirements. The
scavenger runs every 12 hours when enabled.

Do not delete rows directly from the persistence database. Removing an execution row without its History pointer can
strand History branches. Use Temporal APIs to delete whole Workflow Executions and let the History scavenger remove
branches whose Workflow Executions no longer exist.

### Configure custom Search Attributes

Custom Search Attributes must be available on every Temporal Service before a failover:

- With SQL Visibility, custom Search Attribute aliases are part of Namespace metadata and replicate to passive Temporal
  Services.
- With Elasticsearch Visibility, custom Search Attributes are stored in each Temporal Service's Elasticsearch metadata
  and index. Create the same Search Attributes on every Temporal Service.

Use the same Visibility store type across the replication group so every Temporal Service resolves custom Search
Attributes the same way.

### How to delete a Global Namespace

Deleting a Global Namespace from the active Temporal Service does not delete the Namespace record from passive
Temporal Services. To remove it completely, disconnect the passive Temporal Services before deleting any copy:

1. On the active Temporal Service, replace the Namespace's replication Cluster list with only the active Temporal
   Service:

   ```bash
   temporal operator namespace update \
     --address ActiveClusterFrontendAddress \
     --namespace YourNamespaceName \
     --cluster ActiveCluster
   ```

   Before continuing, describe the Namespace against each passive frontend and confirm that its Temporal Service is no
   longer in the replication Cluster list.

2. Delete the Namespace from the active Temporal Service:

   ```bash
   temporal operator namespace delete \
     --address ActiveClusterFrontendAddress \
     --namespace YourNamespaceName
   ```

3. Delete the disconnected copy from each former passive Temporal Service:

   ```bash
   temporal operator namespace delete \
     --address PassiveClusterFrontendAddress \
     --namespace YourNamespaceName
   ```

Confirm that `temporal operator namespace describe` returns a Namespace-not-found error for the original name on
every frontend. The delete Workflow renames the Namespace before a background Workflow reclaims its data.

## How to set up Multi-Cluster Replication {/* #set-up-multi-cluster-replication */}

[Multi-Cluster Replication](/self-hosted-guide/multi-cluster-replication) asynchronously replicates Workflow Execution
Event Histories from active Temporal Services to passive Temporal Services. Each Temporal Service needs the following
values in the `clusterMetadata` section of its configuration file:

1. `enableGlobalNamespace` must be `true`.
2. `failoverVersionIncrement` must be the same across connected Temporal Services.
3. `initialFailoverVersion` must be different for each Temporal Service. No two connected Temporal Services can share a value.

These steps apply to Temporal Server v1.14 and later, which registers remote Temporal Services with the Temporal CLI
instead of the static configuration file. They use two Temporal Services named `clusterA` and `clusterB`.

:::note

Looking for guidance on setting up Multi-Cluster Replication prior to v1.14? See
[Set up Multi-Cluster Replication before v1.14](/self-hosted-guide/multi-cluster-replication-before-v1-14).

:::

:::tip

If you need help when setting up, reach out in the [community Slack](https://temporalio.slack.com).
Good places to start include the **\#support-community** channel, searching through previous conversations, and asking the Temporal-trained large language model in **\#ask-ai**.

Need a Slack invitation? Here's an [invitation link](https://temporal.io/slack).

:::

### Step 1: Configure each Temporal Service with only itself

In each Temporal Service's static configuration, list only that Temporal Service in
[`clusterInformation`](/references/service-configuration#clustermetadata). Set `currentClusterName` and
`masterClusterName` to that Temporal Service's own name. The value of `masterClusterName` is different in each file.

```yaml
# clusterA
clusterMetadata:
  enableGlobalNamespace: true
  failoverVersionIncrement: 100
  masterClusterName: "clusterA"
  currentClusterName: "clusterA"
  clusterInformation:
    clusterA:
      enabled: true
      initialFailoverVersion: 1
      rpcAddress: "127.0.0.1:7233"

# clusterB
clusterMetadata:
  enableGlobalNamespace: true
  failoverVersionIncrement: 100
  masterClusterName: "clusterB"
  currentClusterName: "clusterB"
  clusterInformation:
    clusterB:
      enabled: true
      initialFailoverVersion: 2
      rpcAddress: "127.0.0.1:8233"
```

:::note Why `masterClusterName` and `clusterInformation` differ between the two files

Each Temporal Service starts knowing only about itself, so each file names its own Temporal Service.
You add the other Temporal Service in Step 3 with `temporal operator cluster upsert`, not in the configuration file.

:::

### Step 2: Start both Temporal Services

Start both Temporal Services with their own configuration file.

### Step 3: Register each Temporal Service with the other

Run `temporal operator cluster upsert` against each Temporal Service, and point `--frontend-address` at the other one.
You must run the command on both sides.

```shell
# Register clusterB on clusterA
temporal operator cluster upsert \
  --address 127.0.0.1:7233 \
  --frontend-address 127.0.0.1:8233 \
  --enable-connection

# Register clusterA on clusterB
temporal operator cluster upsert \
  --address 127.0.0.1:8233 \
  --frontend-address 127.0.0.1:7233 \
  --enable-connection
```

See [`temporal operator cluster upsert`](/cli/command-reference/operator#upsert) for all options, including `--enable-replication`.

### Step 4: Verify the connection

List the registered Temporal Services on each side. Each should show the other:

```shell
temporal operator cluster list --address 127.0.0.1:7233
temporal operator cluster list --address 127.0.0.1:8233
```

### Disable or remove a connection

Disable a connection without removing it, or remove it entirely. Run the commands against both Temporal Services, using
`--address` to select the local one and naming the other as the peer.

```shell
# Disable clusterB's registration on clusterA
temporal operator cluster upsert \
  --address 127.0.0.1:7233 \
  --frontend-address 127.0.0.1:8233 \
  --enable-connection=false

# Disable clusterA's registration on clusterB
temporal operator cluster upsert \
  --address 127.0.0.1:8233 \
  --frontend-address 127.0.0.1:7233 \
  --enable-connection=false

# Remove clusterB from clusterA
temporal operator cluster remove \
  --address 127.0.0.1:7233 \
  --name clusterB

# Remove clusterA from clusterB
temporal operator cluster remove \
  --address 127.0.0.1:8233 \
  --name clusterA
```

## How to upgrade Temporal Server with Multi-Cluster Replication

When one Temporal Service is active for every Global Namespace, upgrade the passive Temporal Service before the active
one. Don't fail over a Global Namespace while an upgrade is in progress. See [Upgrade with Multi-Cluster Replication](/self-hosted-guide/upgrade-server#upgrade-with-multi-cluster-replication).
