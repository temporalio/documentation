---
id: activity-heartbeat-timeouts
title: Troubleshoot Activity Heartbeat Timeouts
sidebar_label: Activity Heartbeat Timeouts
description: >-
  Trace why Activities hit their Heartbeat Timeout while still running, from Worker CPU and rate-limit rejections to
  Workflow lock contention and slow writes.
toc_max_heading_level: 3
tags:
  - Activities
  - Metrics
  - Troubleshooting
---

Use this guide when Activities time out on their
[Heartbeat Timeout](/encyclopedia/detecting-activity-failures#heartbeat-timeout) even though their Workers are running and
their code calls Heartbeat.
A Heartbeat counts only once the Temporal Service records it, so a Heartbeat that's delayed anywhere between the Activity
code and the Temporal Service's database can time out the attempt.
Work through the checks in order.
Each one looks at one place a Heartbeat can be delayed.
The last sections cover fixes that apply to several causes, and alerting.

With the default Worker options, and Activity code that calls Heartbeat at least once per throttle interval, each
Heartbeat has 20% of the Heartbeat Timeout to reach the Temporal Service, for example 2 seconds for a 10-second timeout.
For a Heartbeat Timeout above 75 seconds, it has the timeout minus 60 seconds.
[Choose a Heartbeat Timeout](/encyclopedia/detecting-activity-failures#choose-a-heartbeat-timeout) explains why and
covers other Worker options.
Compare each latency in this guide against that time.

## How to run the queries {/* #queries */}

The queries in this guide are [PromQL](https://prometheus.io/docs/prometheus/latest/querying/basics/).
Run them in Grafana's Explore view or the Prometheus expression browser, over a time range that includes the timeouts.
Each query returns a per-second rate or a latency over 5-minute windows, so look for series that rise when the timeouts
do.

Before you run a query, replace `$namespace` with your Namespace name.
In a Grafana dashboard, you can instead define a dashboard variable named `namespace`.
Exporters can change metric names, for example by adding `_total` to counters, so check the names your metrics backend
stores and adjust the queries to match.

Queries on Temporal Service metrics work only on a self-hosted Temporal Service.
On Temporal Cloud, use the [OpenMetrics](/cloud/metrics/openmetrics/metrics-reference) metric this guide names in their
place.
Queries on SDK metrics work as written on both.

## Confirm that the Activity timed out on its Heartbeat Timeout {/* #confirm */}

Open an affected Workflow Execution in the Web UI's Pending Activities view, or run `temporal workflow describe`.
A last failure of `activity Heartbeat timeout` confirms a Heartbeat Timeout rather than a Start-To-Close Timeout.
A rising attempt number means it keeps happening.
If the last Heartbeat time is older than the last started time, the current attempt hasn't recorded a Heartbeat yet.
Delivering the Activity Task and starting the Activity code count against that attempt's first Heartbeat Timeout.

To see how often it happens, count timeouts by Activity Type.
On a self-hosted Temporal Service v1.29.0 or later, `activity_task_timeout` counts every timed-out attempt, including
those that are retried:

```promql
sum by (activityType) (
  rate(activity_task_timeout{
    namespace="$namespace",
    timeout_type="Heartbeat"
  }[5m])
)
```

On Temporal Cloud,
[`temporal_cloud_v1_activity_task_timeout_count`](/cloud/metrics/openmetrics/metrics-reference#temporal_cloud_v1_activity_task_timeout_count)
is already a per-second rate, so query it without `rate()` and look at its Heartbeat series:

```promql
sum by (timeout_type) (
  temporal_cloud_v1_activity_task_timeout_count{
    temporal_namespace="$namespace"
  }
)
```

To group it by Activity Type, enable the opt-in `temporal_activity_type`
[label](/cloud/metrics/openmetrics/metrics-reference#opt-in-labels).

Don't rely on metrics that count only Activities that closed, such as the self-hosted `heartbeat_timeout` metric.
With the default Retry Policy, every Heartbeat Timeout is retried, so those metrics can stay at zero while many attempts
time out.

If only one Activity Type times out, start with its code and the Workers that run it.
If many Activity Types time out at once, start with what they share: the Namespace's rate limits, the History Service,
or the database.

## Rule out a crashed Worker {/* #crashed-worker */}

Check whether the timeouts line up with a Worker restart or network loss.
If the Worker's SDK metrics stopped at that time, and each of its Activities timed out once and then ran on another
Worker, the Worker crashed.
Find out why from your host or container monitoring, and leave the Heartbeat settings alone.
If the same Activities time out attempt after attempt, Heartbeats are arriving late, so continue to the next section.

## Check whether the Temporal Service rejected Heartbeats {/* #rejected */}

Break down failed Heartbeat calls by status code with the SDK's
[`temporal_request_failure`](/references/sdk-metrics#request_failure) metric:

```promql
sum by (status_code) (
  rate(temporal_request_failure{
    operation="RecordActivityTaskHeartbeat",
    namespace="$namespace"
  }[5m])
)
```

Compare the `RESOURCE_EXHAUSTED` series with the timeout rate from [Confirm](#confirm).
The SDK retries a rejected Heartbeat, so rejections matter only when they rise along with the timeouts.
If they don't, go to the [next section](#slow-in-service).

On a self-hosted Temporal Service, find which limit rejected them:

```promql
sum by (service_name, resource_exhausted_cause) (
  rate(service_errors_resource_exhausted{
    operation="RecordActivityTaskHeartbeat",
    namespace="$namespace"
  }[5m])
)
```

Read the `history` series first.
A `frontend` series with the same cause as a `history` series counts the same rejections again, because the Frontend
Service also counts each rejection it passes back from the History Service.
Act on each series as follows:

| Series | What rejected the Heartbeats | What to do |
| --- | --- | --- |
| `frontend` `RpsLimit`, with no `history` `RpsLimit` at the same time | The Namespace rate limit, `frontend.namespaceRPS` or `frontend.globalNamespaceRPS` | Raise the limit for the Namespace, or reduce the Namespace's calls. See [Reduce Heartbeat load](#reduce-load). |
| `history` `RpsLimit` | A History Service rate limit: `history.namespaceRPS` if it's set for the Namespace (v1.32.0 and later), otherwise `history.rps`, which all Namespaces share | If `history.namespaceRPS` is set, raise it or reduce the Namespace's calls. Otherwise, check which Namespaces use up `history.rps`, and consider setting `history.namespaceRPS` for a Namespace with many heartbeating Activities so it can't starve the others. |
| `history` `BusyWorkflow` | Heartbeats waited too long for a Workflow Execution's lock | See [Workflow lock contention](#lock-contention). |
| `history` `PersistenceLimit` | The History Service's [persistence QPS limits](/references/dynamic-configuration#qps-limits-for-persistence-store) | Raise the limit if the database has headroom, or reduce writes. See [Reduce Heartbeat load](#reduce-load). |

See [Service-level RPS limits](/references/dynamic-configuration#service-level-rps-limits) for the dynamic configuration
keys.

If the SDK reports `RESOURCE_EXHAUSTED` but no Temporal Service series does, the Heartbeat was probably larger than the
4 MB gRPC message limit, which rejects it before the Temporal Service counts it.
Keep Heartbeat details small; see [Heartbeat details](/encyclopedia/detecting-activity-failures#heartbeat-details).

On Temporal Cloud, check [throttling against your Namespace limits](/cloud/service-health#rps-aps-rate-limits) and the
`RecordActivityTaskHeartbeat` operation on
[`temporal_cloud_v1_resource_exhausted_error_count`](/cloud/service-health#detecting-resource-exhaustion).

## Check whether Heartbeats were slow in the Temporal Service {/* #slow-in-service */}

On a self-hosted Temporal Service, compare the p99 Heartbeat latency in each service against the time a Heartbeat has:

```promql
histogram_quantile(0.99,
  sum by (service_name, le) (
    rate(service_latency_bucket{
      operation="RecordActivityTaskHeartbeat",
      namespace="$namespace"
    }[5m])
  )
)
```

The `frontend` series includes the time spent in the History Service.
If both series stay well under the time a Heartbeat has while timeouts happen, the Temporal Service probably isn't
delaying most Heartbeats; go to [Check whether the Worker sent Heartbeats late](#worker-late).
If the Worker checks find nothing, come back to [Workflow lock contention](#lock-contention), because a Namespace-wide
p99 can hide a few contended Workflow Executions.
If `frontend` is high and `history` is low, the Frontend Service is retrying calls the History Service rejected; see the
`history` `RpsLimit` row in the [previous section](#rejected).

If `history` is high, find out whether the Workflow lock or the database slowed it.

### Workflow lock contention {/* #lock-contention */}

Check the p99 Workflow lock latency:

```promql
histogram_quantile(0.99,
  sum by (le) (
    rate(cache_latency_bucket{operation="HistoryCacheGetOrCreate"}[5m])
  )
)
```

Then check for timer tasks the History Service throttled because the Workflow was busy:

```promql
sum by (operation) (
  rate(task_errors_throttled{
    operation=~"TimerActive.*",
    resource_exhausted_cause="BusyWorkflow",
    namespace="$namespace"
  }[5m])
)
```

The throttled timer tasks rise before any Heartbeat is late, so they're an early warning.

If either is high, spread heartbeating Activities across Workflow Executions: run fewer at once, or move them into
[Child Workflows](/child-workflows).
Heartbeats in one Workflow Execution wait for its lock; see
[Choose a Heartbeat Timeout](/encyclopedia/detecting-activity-failures#choose-a-heartbeat-timeout).
On Temporal Cloud, see [Workflow lock contention](/cloud/service-health#workflow-lock-contention-busyworkflow).

### Slow or failing database writes {/* #slow-persistence */}

Check [`persistence_latency`](/references/service-metrics#persistence_latency) and
[`persistence_errors`](/references/service-metrics#persistence_errors) for `UpdateWorkflowExecution`, the write that
records each Heartbeat.
If writes are slow or failing, fix the database's latency or errors instead of changing Heartbeat settings.

## Check whether the Worker sent Heartbeats late {/* #worker-late */}

On a self-hosted Temporal Service, compare the SDK's [`temporal_request_latency`](/references/sdk-metrics#request_latency)
for `RecordActivityTaskHeartbeat` with the Temporal Service latency from the previous section.
If the SDK sees slow calls that the Temporal Service handled quickly, the time was lost in the Worker or on the network.
On Temporal Cloud, skip this comparison and work through the Worker and network checks below.

Check host CPU in your own monitoring, and compare it with
[`temporal_worker_task_slots_used`](/references/sdk-metrics#worker_task_slots_used) for Activity Workers.
A Worker short of CPU starts Activities late and sends their Heartbeats late.
If CPU is saturated while many slots are in use, lower the Worker's maximum concurrent Activity executions or add
Workers; see [Worker performance](/develop/worker-performance).

On the Java SDK, also lower the Worker's maximum concurrent Activity executions when Heartbeat calls are slow, because
Heartbeats wait for one of 4 threads that all Activities on the Worker share.
See [Avoid delays from the Heartbeat thread pool](/develop/java/activities/timeouts#heartbeat-threads).

Don't shorten retry backoff for these Activities, because each retry adds load to an already busy Worker.
See [What happens after a Heartbeat Timeout](/encyclopedia/detecting-activity-failures#after-a-heartbeat-timeout).

If neither CPU nor, on Java, the Heartbeat threads explain the delay, check the network and any load balancer or proxy
between the Workers and the Frontend Service.

## Give Heartbeats more time {/* #lengthen-timeout */}

If Heartbeat calls regularly take close to the time they have, lengthen the Heartbeat Timeout.
This gives each Heartbeat more time but detects a failed Worker later.

1. Change the Heartbeat Timeout in the Workflow code, so Activities scheduled after you deploy get it.
   If the new value is longer than the Start-To-Close Timeout, raise that too.
   The Temporal Service caps the Heartbeat Timeout at the Start-To-Close Timeout
   ([details](/encyclopedia/detecting-activity-failures#heartbeat-timeout-zero)).
2. Code changes don't reach Activities that are already pending, so raise it on them with
   [`temporal activity update-options --heartbeat-timeout`](/cli/command-reference/activity#update-options).
   Target each Activity by its Activity ID.
   Use `--query` only when the new value suits every pending Activity in every matching Workflow Execution, because it
   updates all of them, including Activities with longer timeouts and Activities that don't Heartbeat.

Don't shorten the Heartbeat Timeout of a running Activity.
The Temporal Service applies the new timeout right away, but the Worker keeps sending Heartbeats at the throttle interval
of the original timeout, so the attempt times out before its next Heartbeat arrives.

## Reduce Heartbeat load {/* #reduce-load */}

If rate limits rejected Heartbeats or the History Service is busy, reduce how many Heartbeat requests and writes your
Activities cause.
Each heartbeating Activity adds load even when no Heartbeat is late.
In each [throttle interval](/encyclopedia/detecting-activity-failures#throttling), a steadily heartbeating Activity
sends one `RecordActivityTaskHeartbeat` request, which causes one `UpdateWorkflowExecution` write.
The History Service writes again each time the timer for the Heartbeat deadline fires and the History Service moves the
deadline.
For Heartbeat Timeouts up to 75 seconds, that's once per throttle interval.
For longer timeouts, it's close to once per Heartbeat Timeout.
On a Namespace replicated to other clusters, each Heartbeat also adds a replication task.
On Temporal Cloud, each recorded Heartbeat is also an [Action](/evaluate/cloud/actions#activity).

For example, 1,000 Activities with a 10-second Heartbeat Timeout have an 8-second throttle interval, so they cost an
estimated 125 requests and 250 writes a second.
On a self-hosted Temporal Service, this query estimates the History Service load from a Namespace's Heartbeats.
To see how close the Namespace is to a rate limit, use the `service_errors_resource_exhausted` query in
[Check whether the Temporal Service rejected Heartbeats](#rejected) instead, because this query counts only calls that
reached the History Service.

```promql
sum(
  rate(service_requests{
    service_name="history",
    operation="RecordActivityTaskHeartbeat",
    namespace="$namespace"
  }[5m])
)
```

Reduce the load with these changes, from least to most effect on how the Activities behave:

1. Heartbeat only from Activities that need it; see
   [Which Activities should Heartbeat?](/encyclopedia/detecting-activity-failures#which-activities-should-heartbeat)
   To remove an Activity's Heartbeat load, remove its Heartbeat calls.
   Removing only the Heartbeat Timeout doesn't help, because Heartbeat calls still send at the
   [default throttle interval](/encyclopedia/detecting-activity-failures#throttling).
2. Keep Heartbeat details small.
   This shrinks each write but doesn't reduce how many there are.
3. Lengthen the Heartbeat Timeout where the Activity can tolerate detecting a failed Worker later.
4. Raise `maxHeartbeatThrottleInterval` in the Worker options for Activities with Heartbeat Timeouts above 75 seconds.
   Cancellations, Pauses, and Resets then reach the Activity later; see
   [Throttling](/encyclopedia/detecting-activity-failures#throttling).

## Alert on Heartbeat Timeouts {/* #alert */}

Alert when Heartbeat Timeouts continue for 10 minutes or more, using the per-attempt query from
[Confirm that the Activity timed out](#confirm).
When it fires, check for Worker restarts first, as in [Rule out a crashed Worker](#crashed-worker).
A crashed Worker's Activities reach their Heartbeat deadlines at different times, so a crash can keep the rate above zero
for a while.
If no Worker restarted, Heartbeats keep arriving late.

Add the SDK alert for [NOT_FOUND on Activity heartbeat](/troubleshooting/request-failures#not_found-on-activity-heartbeat).
It fires when a Worker keeps running an attempt that the Temporal Service already ended, whether by a Heartbeat
Timeout, another timeout, or a closed Workflow Execution.
Confirm Heartbeat Timeouts with the per-attempt query in [Confirm that the Activity timed out](#confirm).
It misses attempts that never Heartbeat again, such as those on a crashed Worker.

Also alert on Namespace throttling, which can catch a capacity problem before any attempt times out; see
[Monitoring trends against limits](/cloud/service-health#rps-aps-rate-limits).

For a deeper walkthrough of how a self-hosted Temporal Service records and checks Heartbeats, with test results, see the
[Activity Heartbeat Timeouts playbook](https://github.com/tsurdilo/temporal-server-operations/blob/main/playbooks/activity-heartbeat-timeouts.md)
in the Temporal server operations repository.
