---
id: pause
title: Pause an Activity
sidebar_label: Pause
description: Stop an Activity's retries without closing the Execution, detect a Pause from Activity code, and resume it later with Unpause.
slug: /activity-operations/pause
toc_max_heading_level: 4
tags:
  - Concepts
  - Activities
  - Temporal CLI
  - Job Queue
---

Pause stops the Temporal Service from scheduling retries of an [Activity Execution](/activity-execution) until you
[unpause it](/activity-operations/unpause). When a running attempt sends its next
[Heartbeat](/encyclopedia/detecting-activity-failures#activity-heartbeat), the SDK signals the Activity code to stop.

## When to pause

- An Activity is calling an external service that's experiencing issues, and you want to stop retries until the service
  recovers.
- You need to inspect or change configuration before the Activity retries.
- You're rolling out a new Worker version and want to hold specific Activities until the deploy is complete.

## What happens when you pause an Activity

If you pause an Activity inside a Workflow, the Workflow can keep running while it waits for the Activity's result.
It can still receive [Signals, Queries, and Updates](/encyclopedia/workflow-message-passing). If the Activity's
[Schedule-To-Close deadline](/encyclopedia/detecting-activity-failures#schedule-to-close-timeout) passes while it is
paused, the Activity can time out when you unpause it.

If you pause a Standalone Activity between attempts, it stays pending and any Client waiting for its result stays
blocked. If the Activity reaches its Schedule-To-Close deadline, it can time out while paused.

Time spent paused counts toward the Schedule-To-Close Timeout. Use [`update-options`](/activity-operations/update-options)
to extend the timeout. Update an Activity inside a Workflow before you unpause it, and update a Standalone Activity
before its deadline.

Pausing an already paused Activity has no effect. Pausing a completed Activity returns an error.

### In-flight attempts

The SDK indicates a pause by raising an exception or canceling the Activity's context. See
[Detect pause in Activity code](#detect-pause-in-activity-code).

An Activity without Heartbeat can keep running after you pause it. If the attempt succeeds, Temporal delivers the
result as usual. If the attempt fails with retries remaining, Pause holds the next attempt.

Pausing doesn't move the Heartbeat deadline. A paused Activity doesn't time out on its
[Heartbeat Timeout](/encyclopedia/detecting-activity-failures#after-a-heartbeat-timeout), but the deadline stays at its
last recorded Heartbeat plus the Heartbeat Timeout. If you unpause after that deadline while an attempt is still
running, the attempt times out immediately and the next attempt starts.

## CLI usage

```bash
temporal activity pause \
  --workflow-id my-workflow \
  --activity-id my-activity \
  --reason "Downstream API is down, pausing until recovery"
```

To target a Standalone Activity, omit `--workflow-id`:

```bash
temporal activity pause \
  --activity-id my-activity \
  --reason "Downstream API is down, pausing until recovery"
```

Check whether the Activity is paused in the [CLI or UI](/activity-operations#observability).
See the [CLI reference for `temporal activity pause`](/cli/command-reference/activity#pause) for all options.

## Detect pause in Activity code

Activities with Heartbeat can detect that an interruption was caused by Pause rather than a timeout or Workflow
Cancellation. A paused Activity resumes later. A Cancelled Activity doesn't. Your Activity code may need to handle these
cases differently, for example releasing held resources on Pause while preserving them on Cancellation, or vice versa.

| SDK        | Version  | How to detect Pause                                                  |
| ---------- | -------- | -------------------------------------------------------------------- |
| Go         | v1.34.0+ | `context.Cause(ctx)` returns `activity.ErrActivityPaused`            |
| Java       | v1.29.0+ | Catch `ActivityPausedException`                                      |
| TypeScript | v1.12.3+ | Check `cancellationDetails.paused === true`                          |
| Python     | v1.12.0+ | Check `cancellation_details().paused` on `asyncio.CancelledError`    |
| .NET       | v1.7.0+  | Check `CancellationDetails.IsPaused` on `OperationCanceledException` |

## Interaction with Workflow pause

[Workflow Pause](/encyclopedia/workflow/workflow-pause) and Activity Pause are independent. Both stop Activity retries,
but they must be unpaused separately.

- Workflow Pause blocks retries but doesn't interrupt in-flight executions via Heartbeat. Activity Pause does.
- If both are active, both must be unpaused before the Activity resumes.

## Limitations

- **Pause operates on individual Activities.** There's no `--query` flag on `pause`, so there's no batch form. To pause
  multiple Activities, issue separate commands for each Activity ID. See [Batch operations](/activity-operations#batch-operations).
- **No Namespace-wide query for paused Workflow Activities.** You must know the Workflow ID. See
  [Observability](/activity-operations#observability).
