---
id: workflow-schedule
title: Schedule
description: A Schedule contains instructions for starting a Workflow Execution at specific times. Schedules provide a more flexible and user-friendly approach than Temporal Cron Jobs. 
slug: /schedule
toc_max_heading_level: 4
tags:
  - Concepts
  - Workflows

---

import { ReleaseNoteHeader } from '@site/src/components';

This page discusses [Schedule](#schedule).

## What is a Schedule? {/* #schedule */}

A Schedule contains instructions for starting a [Workflow Execution](/workflow-execution) at specific times.
Schedules provide a more flexible and user-friendly approach than [Temporal Cron Jobs](/cron-job).

- [How to enable Schedules](#limitations)
- [How to operate Schedules using the Temporal CLI](/cli/command-reference/schedule)

A Schedule has an identity and is independent of a Workflow Execution.
This differs from a Temporal Cron Job, which relies on a cron schedule as a property of the Workflow Execution.

:::info

For triggering a Workflow Execution at a specific one-time future point rather than on a recurring schedule, the [Start Delay](/workflow-execution/timers-delays#delay-workflow-execution) option should be used instead of a Schedule.

:::

### Action

The Action of a Schedule is where the Workflow Execution properties are established, such as Workflow Type, Task Queue, parameters, and timeouts.

Workflow Executions started by a Schedule have the following additional properties:

- The Action's timestamp is appended to the Workflow Id.
- The `TemporalScheduledStartTime` [Search Attribute](/search-attribute) is added to the Workflow Execution.
  The value is the Action's timestamp.
- The `TemporalScheduledById` Search Attribute is added to the Workflow Execution.
  The value is the Schedule Id.

### Spec

The Schedule Spec defines when the Action should be taken.
Unless many Schedules have Actions scheduled at the same time, Actions should generally start within 1 second of the specified time.
There are two kinds of Schedule Spec:

- A simple interval, like "every 30 minutes" (aligned to start at the Unix epoch, and optionally including a phase offset).
- A calendar-based expression, similar to the "cron expressions" supported by lots of software, including the older Temporal Cron feature.

These two kinds have multiple representations, depending on the interface or SDK you're using, but they all support the same features.

In the Temporal CLI, for example, an interval is specified as a string like `45m` to mean every 45 minutes, or `6h/5h` to mean every 6 hours but at the start of the fifth hour within each period.

In the Temporal CLI, a calendar expression can be specified as either a traditional cron string with five (or six or seven) positional fields, or as JSON with named fields:

```json
{
  "year": "2022",
  "month": "Jan,Apr,Jul,Oct",
  "dayOfMonth": "1,15",
  "hour": "11-14"
}
```

The following calendar JSON fields are available:

- `year`
- `month`
- `dayOfMonth`
- `dayOfWeek`
- `hour`
- `minute`
- `second`
- `comment`

Each field can contain a comma-separated list of ranges (or the `*` wildcard), and each range can include a slash followed by a skip value.
The `hour`, `minute`, and `second` fields default to `0` while the others default to `*`, so you can describe many useful specs with only a few fields.

For `month`, names of months may be used instead of integers (case-insensitive, abbreviations permitted).
For `dayOfWeek`, day-of-week names may be used.

The `comment` field is optional and can be used to include a free-form description of the intent of the calendar spec, useful for complicated specs.

No matter which form you supply, calendar and interval specs are converted to canonical representations.
What you see when you "describe" or "list" a Schedule might not look exactly like what you entered, but it has the same meaning.

#### Phase offset

By default, intervals align to the Unix epoch (January 1, 1970 at midnight UTC), so without a phase offset, a 7-day interval would fire every Thursday at whatever time midnight UTC equates to in your local time, which may not be convenient for your use case.

Use a phase offset when you need your recurring Schedule to fire at a specific, human-meaningful time like every 10 days at 5pm UTC on a particular date, rather than accepting the arbitrary time the epoch alignment produces.

There is an `offset` parameter you can set so an `interval` spec fires exactly at a pre-determined date and time. Here's an example of how you can calculate the `offset` and apply it to your Schedules.

Timestamps are measured with UNIX time. That means 7 days is 604,800 seconds (7 * 24 * 60 * 60), 5 days is 432,000 (5 * 24 * 60 * 60), and so on. The Schedule fires when the following condition is true:

```
((currentTimestampUTC - phase offset) % interval) == 0
```

So using an interval of 7 days and a phase offset of 0, that means the Schedule fires on `December 28th 2023, at midnight UTC`:

```
((1703721600 - 0) % 604800) = 0
```

For an interval of 5 days and a phase offset of 0, the Schedule fires on `December 29th 2023`

```
((1703808000 - 0) % 432000) = 0
```

You can calculate the phase offset you need for any interval. Take the UNIX timestamp of any date and time you want your Schedule to execute, then calculate the following:

```
phase offset = referenceTimestampUTC % interval
```

For example, if you want a Schedule that will fire every 10 days, including Jun 19th 2024 at 5pm UTC, you need to calculate the UNIX timestamp:

```
UNIX Timestamp of 2024-06-19T17:00:00 UTC = 1718816400
```

Then you need to calculate the number of seconds for your interval:

```
Interval of 10 days = (10 * 24 * 60 * 60) = 864000
```

Finally, you can calculate the phase offset you need:

```
phase offset = 1718816400 % 864000 = 320400
```

So you will set your Schedule interval to `864000s` (10 days) and phase to `320400s` and you get exactly every 10 days at 5pm UTC.

#### Other Spec features

**Multiple intervals/calendar expressions:** A Spec can have combinations of multiple intervals and/or calendar expressions to define a specific Schedule.

**Time bounds:** Provide an absolute start or end time (or both) with a Spec to ensure that no actions are taken before the start time or after the end time.

**Exclusions:** A Spec can contain exclusions in the form of zero or more calendar expressions.
This can be used to express scheduling like "each Monday at noon except for holidays".
You'll have to provide your own set of exclusions and include it in each schedule; there are no pre-defined sets.
(This feature isn't currently exposed in the Temporal CLI or the Temporal Web UI.)

**Jitter:** If given, a random offset between zero and the maximum jitter is added to each Action time (but bounded by the time until the next scheduled Action).

#### Time zones {/* #time-zones */}

By default, calendar-based expressions are interpreted in UTC.
Temporal recommends UTC. UTC has no DST and its rules don't change, so Actions aren't skipped, doubled, or shifted.
To use another time zone, give the Spec an IANA time zone name, such as `America/New_York`.
Intervals count absolute time and ignore the time zone.

Calendar-based expressions match clock times in the Spec's time zone.
A time that doesn't exist on the day clocks spring forward doesn't match, so an Action set for 2:30 AM doesn't run that day.
A time that occurs twice on the day clocks fall back matches both times, so an Action set for 1:30 AM runs twice that day.

The Temporal Service loads each time zone definition from the time zone database (tzdata) on the host it runs on, and falls back to a copy embedded in the Temporal Server binary.
The official Temporal Server Docker images include the tzdata package from Alpine Linux.
If you self-host, you're responsible for keeping tzdata current.
An upgrade of the Temporal Service can include a tzdata update, which can change when your Schedules take Actions.

When a time zone's rules change, for example when a region stops observing DST, a new tzdata release follows.
After the Temporal Service picks up the new definition, a running Schedule may still take its next Actions at times computed under the old definition.
For example, if a region stops falling back for winter, an Action set for 9:00 AM daily may run at 10:00 AM local time.
To apply the new definition right away, send an update that keeps the Schedule's current settings, with your SDK's update method or the API.
You can also use [`temporal schedule update`](/cli/command-reference/schedule#update), passing all of the Schedule's current settings, because the command replaces the whole Schedule.
Don't use it for a Schedule with exclusions: the CLI can't set them, so the update removes them.

To avoid depending on the Temporal Service's tzdata, use UTC.
To control the definition yourself, embed it (a TZif file from the time zone database) in the Spec's `timezone_data` field through the API.
You're then responsible for updating it when the definition changes.
The Temporal CLI and Web UI don't support embedded definitions.

### Pause

A Schedule can be Paused.
When a Schedule is Paused, the Spec has no effect.
However, you can still force manual actions by using the [temporal schedule trigger](/cli/command-reference/schedule#trigger) command.

To assist communication among developers and operators, a “notes” field can be updated on pause or resume to store an explanation for the current state.

Pausing a Schedule is different from pausing a Workflow Execution.
Schedule Pause stops the Schedule from taking future Actions, but it doesn't pause or otherwise affect any Workflow Executions that the Schedule already started.

### Policies

A Schedule supports a set of Policies that enable customizing behavior.

#### Overlap Policy

The Overlap Policy controls what happens when it is time to start a Workflow Execution but a previously started Workflow Execution is still running.
The following options are available:

- `Skip`: **Default**.
  Nothing happens; the Workflow Execution is not started.
- `BufferOne`: Starts the Workflow Execution as soon as the current one completes.
  The buffer is limited to one.
  If another Workflow Execution is supposed to start, but one is already in the buffer, only the one in the buffer eventually starts.
- `BufferAll`: Buffers Actions while another Workflow Execution is running.
  They are started sequentially, subject to the Catchup Window and internal buffer limits.
- `CancelOther`: Cancels the running Workflow Execution, and then starts the new one after the old one completes cancellation.
- `TerminateOther`: Terminates the running Workflow Execution and then starts the new one without waiting for Workflow cooperation.
- `AllowAll` Starts any number of concurrent Workflow Executions.
  With this policy (and only this policy), more than one Workflow Execution, started by the Schedule, can run simultaneously.

#### Interaction with Workflow Pause {/* #workflow-pause */}

<ReleaseNoteHeader type="prerelease">
  Workflow Pause is in Pre-release. APIs and behavior may change before the stable release.
</ReleaseNoteHeader>

[Workflow Pause](/cli/command-reference/workflow#pause) pauses a specific Workflow Execution.
If that Workflow Execution was started by a Schedule, the Schedule itself stays active unless you also pause the Schedule.

A Paused Workflow Execution is still an open Workflow Execution, so it counts as the currently running execution when the Schedule evaluates its Overlap Policy.
This affects regularly scheduled Actions, manual triggers, and Backfills:

- With `Skip`, each new scheduled Action is skipped while the previous scheduled Workflow Execution remains Paused.
- With `BufferOne`, one Action can wait behind the Paused Workflow Execution. Additional Actions are skipped while the buffer is full.
- With `BufferAll`, matching Actions are buffered, subject to the Catchup Window and internal buffer limits, and won't start until the Paused Workflow Execution closes.
- With `AllowAll`, new Workflow Executions can start even while the earlier Workflow Execution is Paused.
- With `CancelOther`, the Schedule requests cancellation of the Paused Workflow Execution and starts the next Workflow Execution only after the canceled Workflow Execution closes. If the Paused Workflow Execution can't process cancellation until it is unpaused, the next start still waits.
- With `TerminateOther`, the Schedule terminates the Paused Workflow Execution and then starts the next Workflow Execution without waiting for Workflow cooperation.

If you pause a Workflow Execution for investigation and don't want the Schedule to skip or buffer future Actions, pause the Schedule too.
When you're ready to resume the automation, unpause the Workflow Execution and then unpause the Schedule.
If Actions were skipped while the Workflow Execution was Paused, use [Backfill](#backfill) to run them intentionally with the Overlap Policy you want.

#### Catchup Window

The Temporal Service might be down or unavailable, or an Overlap Policy might delay an Action past its scheduled time.
The Catchup Window controls how late an automated Action can be taken.
The default is one year, meaning Actions will be taken unless over one year late.
If your Actions are more time-sensitive, you can set the Catchup Window to a smaller value (minimum ten seconds), accepting that an outage or other delay longer than the window could lead to missed Actions.
The window is measured from the jitter-adjusted Action time, if jitter is configured.
Manual triggers and Backfills are not restricted by the Catchup Window.
(But you can always [Backfill](#backfill).)

For examples of skipped Actions, buffering delays, and cancellation behavior, see [Common pitfalls](/troubleshooting/schedule-missed-actions#common-pitfalls).

#### Pause-on-failure

If this policy is set, a Workflow Execution started by a Schedule that ends with a failure or timeout (but not Cancellation or Termination) causes the Schedule to automatically pause.

Note that with the `AllowAll` Overlap Policy, this pause might not apply to the next Workflow Execution, because the next Workflow Execution might have started before the failed one finished.
It applies only to Workflow Executions that were scheduled to start after the failed one finished.

### Backfill

A Schedule can be Backfilled.
When a Schedule is Backfilled, all the Actions that would have been taken over a specified time period are taken now (in parallel if the `AllowAll` [Overlap Policy](#overlap-policy) is used; sequentially if `BufferAll` is used).
You might use this to fill in runs from a time period when the Schedule was paused due to an external condition that's now resolved, or a period before the Schedule was created.

### Limit number of Actions

A Schedule can be limited to a certain number of scheduled Actions.
Manual triggers and Backfills don't count toward the limit, and they still work after the Schedule reaches it.
When the Schedule reaches the limit, it stops taking scheduled Actions.
Unlike a Paused Schedule, it then becomes eligible for [automatic deletion](#automatic-deletion).

### Automatic deletion

The Temporal Service automatically deletes a Schedule that can no longer take scheduled Actions.
A Schedule can no longer take scheduled Actions when any of the following is true:

- Its Spec has no future matching times, such as a calendar Spec restricted to a year that has passed.
- Its Spec defines no times at all, such as a Schedule that you only trigger manually.
- Its end time has passed.
- Limited Actions are enabled and the remaining Action count reaches zero.

A Paused Schedule isn't deleted, so you can resume it.
Pending Backfills also delay automatic deletion.

After a Schedule becomes eligible, the Temporal Service waits for a set period, separate from the Namespace [Retention Period](/temporal-service/temporal-server#retention-period), and then deletes it.
The Schedule has no setting for this period, and the exact deletion time isn't guaranteed.
The wait starts from the Schedule's most recent creation, update, or Action, so updating or triggering the Schedule starts the wait over.
An update that gives the Schedule future Actions, such as adding remaining Actions or moving its end time later, makes it active again.
You can describe the Schedule until it's deleted.
To remove it sooner, [delete the Schedule explicitly](/cli/command-reference/schedule#delete).

Deleting a Schedule, automatically or explicitly, doesn't cancel or terminate Workflow Executions that it started.
After the Schedule is deleted, you can reuse its Schedule ID.

### Last completion result

A Workflow started by a Schedule can obtain the completion result from the most recent successful run.
(How you do this depends on the SDK you're using.)

For overlap policies that don't allow overlap, “the most recent successful run” is straightforward to define.
For the `AllowAll` policy, it refers to the run that completed most recently, at the time that the run in question is started.
Consider the following overlapping runs:

```
time -------------------------------------------->
 A     |----------------------|
 B               |-------|
 C                          |---------------|
 D                                |--------------T
```

If D asks for the last completion result at time T, it gets the result of A.
Not B, even though B started more recently, because A completed later.
And not C, even though C completed after A, because the result for D is captured when D is started, not when it's queried.

Failures and timeouts do not affect the last completion result.

:::note

When a Schedule triggers a Workflow that completes successfully and yields a result, the result from the initial Schedule execution can be accessed by the subsequent scheduled execution through `LastCompletionResult`.

Be aware that if, during the subsequent run, the Workflow employs the [Continue-As-New](/workflow-execution/continue-as-new) feature, `LastCompletionResult` won't be accessible for this new Workflow iteration.

It is important to note that the [status](/workflow-execution#workflow-execution-status) of the subsequent run is marked as `Continued-As-New` and not as `Completed`.

:::

:::caution

A scheduled Workflow Execution may complete with a result up to the maximum blob size (2 MiB by default).
However, due to internal limitations, results that are within 1 KiB of this limit cannot be passed to the next execution.
So, for example, a Workflow Execution that returns a result of size 2,096,640 bytes (which is above 2MiB - 1KiB limit)
will be allowed to complete successfully, but that value will not be available as a last completion result.
This limitation may be lifted in the future.

:::

### Last failure

A Workflow started by a Schedule can obtain the details of the failure of the most recent run that ended at the time when the Workflow in question was started. Unlike last completion result, a _successful_ run _does_ reset the last failure.

### Limitations

Internally, a Schedule is implemented as a Workflow.
This backing Workflow Execution stays open for as long as the Schedule exists, so each running Schedule contributes to [Active Storage](/cloud/pricing#storage).
Deleting a Schedule you no longer need reduces this Active Storage footprint, but its closed history still counts toward [Retained Storage](/cloud/pricing#storage) for your Namespace's retention period afterward.
This includes a Schedule that can no longer take scheduled Actions, until [automatic deletion](#automatic-deletion) removes it.
See [Cost optimization: Storage](/best-practices/cost-optimization#active-storage) for more.

If you're using Elasticsearch, these Workflow Executions are hidden from normal views.

`ListSchedules` and `CountSchedules` are served by the Visibility subsystem. They share the [Visibility API rate limit](/evaluate/cloud/limits#visibility-api-rate-limit) and are eventually consistent, so a newly created or deleted schedule may not appear in the list right away. For more detail, see [Operations that use Visibility](/visibility#operations-that-use-visibility).
