---
id: unpause
title: Unpause an Activity
sidebar_label: Unpause
description: Unpausing reschedules an Activity immediately and discards retry backoff, but keeps its attempt count, Heartbeat details, and timeouts.
slug: /activity-operations/unpause
toc_max_heading_level: 4
tags:
  - Concepts
  - Activities
  - Temporal CLI
  - Job Queue
---

Unpause resumes a paused Activity Execution.

## When to unpause

- The downstream service or dependency that caused you to pause has recovered.
- A code deploy or configuration change is complete and the Activity is safe to retry.
- You paused an Activity for investigation and are ready to let it proceed.

## What happens when you unpause an Activity

- **The Activity is rescheduled immediately.** Any remaining retry backoff is discarded. The next execution starts right
  away.
- **Attempt count, Heartbeat details, and timeouts are preserved.** The Activity resumes from where it left off. Use
  [Reset](/activity-operations/reset) to restart from attempt 1.

Unpause is idempotent. Unpausing an Activity that isn't paused has no effect. Unpausing an Activity that has already
completed returns an error.

## CLI usage

```bash
temporal activity unpause \
  --workflow-id my-workflow \
  --activity-id my-activity
```

To target a Standalone Activity, omit `--workflow-id`:

```bash
temporal activity unpause \
  --activity-id my-activity
```

See the [CLI reference for `temporal activity unpause`](/cli/command-reference/activity#unpause) for all options.

## Important considerations

- **Unpausing many Activities at once can overwhelm downstream services.** If you paused multiple Activities because a
  service was down, unpausing them all at the same time sends all retries simultaneously. Consider unpausing in batches
  to avoid overwhelming a recovering service.
- **Unpausing doesn't override Workflow Pause.** If the parent Workflow is also paused, unpausing the Activity alone
  isn't enough. Both must be unpaused before the Activity resumes. See
  [Interaction with Workflow pause](/activity-operations/pause#interaction-with-workflow-pause).
- **Unpausing doesn't reset the attempt count.** The Activity retries from its current attempt number. Use
  [Reset](/activity-operations/reset) to restart from attempt 1.
- **An Activity inside a Workflow can time out if you unpause it after its deadline.** Check its
  [Schedule-To-Close deadline](/activity-operations/pause#what-happens-when-you-pause-an-activity).
  If the Activity needs more time, use [`update-options`](/activity-operations/update-options) before you unpause it.
- **Unpause doesn't interrupt or duplicate an in-flight execution that doesn't Heartbeat.** If an Activity without
  Heartbeat is still running when you unpause, it continues to completion. The Temporal Service doesn't schedule a concurrent execution. If the
  in-flight execution fails, the next retry proceeds normally.
- **An Activity that Heartbeats can get a concurrent attempt.** If its Heartbeat deadline passed while it was paused,
  unpausing times out the running attempt and schedules the next one, which can run alongside it. See
  [In-flight attempts](/activity-operations/pause#in-flight-attempts).
