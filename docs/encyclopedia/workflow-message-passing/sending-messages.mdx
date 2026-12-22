---
id: sending-messages
title: Sending Signals, Queries, & Updates
description: Signals, Queries, and Updates facilitate interactions with Workflow Executions.
slug: /sending-messages
tags:
- Concepts
- Signals
- Queries
- Updates
- Messages
---

import { RelatedReadContainer, RelatedReadItem } from '@site/src/components';

This page explains how to send messages to Workflows and how Queries and Updates reach Workers.
It covers the following topics:

- [Sending Signals](#sending-signals)
- [Sending Updates](#sending-updates)
- [Sending Queries](#sending-queries)
- [How Queries and Updates reach a Worker](#message-delivery-latency)

### Sending Signals {/* #sending-signals */}

You can send Signals from any Temporal Client, the Temporal CLI, or you can Signal one Workflow to another.

You can also Signal-With-Start to lazily initialize a Workflow while sending a Signal.

#### Send a Signal from a Temporal Client or the CLI

<RelatedReadContainer>
    <RelatedReadItem path="/cli/command-reference/workflow#signal" text="Send a Signal using the Temporal CLI" archetype="feature-guide" />
    <RelatedReadItem path="/develop/go/workflows/message-passing#send-signal-from-client" text="Send Signals with the Go SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#send-signal-from-client" text="Send Signals with the Java SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#send-signal-from-client" text="Send Signals with the PHP SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#send-signal-from-client" text="Send Signals with the Python SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#send-signal-from-client" text="Send Signals with the TypeScript SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#send-signal-from-client" text="Send Signals with the .NET SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#signals" text="Send Signals with the Ruby SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#signals" text="Send Signals with the Rust SDK" archetype="feature-guide" />
</RelatedReadContainer>

#### Send a Signal from one Workflow to another

<RelatedReadContainer>
    <RelatedReadItem path="/develop/go/workflows/message-passing#send-signal-from-workflow" text="Send Signals from Workflows with the Go SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#send-signal-from-workflow" text="Send Signals from Workflows with the Java SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#send-signal-from-workflow" text="Send Signals from Workflows with the PHP SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#send-signal-from-workflow" text="Send Signals from Workflows with the Python SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#send-signal-from-workflow" text="Send Signals from Workflows with the TypeScript SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#send-signal-from-workflow" text="Send Signals from Workflows with the .NET SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#send-signal-from-workflow" text="Send Signals from Workflows with the Ruby SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#from-a-workflow" text="Send Signals from Workflows with the Rust SDK" archetype="feature-guide" />
</RelatedReadContainer>

#### Signal-With-Start {/* #signal-with-start */}

Signal-With-Start is a great tool for lazily initializing Workflows. When you send this operation, if there is a running Workflow Execution with the given Workflow Id, it will be Signaled. Otherwise, a new Workflow Execution starts and is immediately sent the Signal.

<RelatedReadContainer>
    <RelatedReadItem path="/develop/go/workflows/message-passing#signal-with-start" text="Signal-With-Start using the Go SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#signal-with-start" text="Signal-With-Start using the Java SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#signal-with-start" text="Signal-With-Start using the PHP SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#signal-with-start" text="Signal-With-Start using the Python SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#signal-with-start" text="Signal-With-Start using the TypeScript SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#signal-with-start" text="Signal-With-Start using the .NET SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#signal-with-start" text="Signal-With-Start using the Ruby SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#signal-with-start" text="Signal-With-Start using the Rust SDK" archetype="feature-guide" />
</RelatedReadContainer>

#### Signals to a closed Workflow Execution {/* #signal-closed-workflow */}

The Temporal Service accepts a Signal only while the Workflow Execution is running.
A Signal sent from a Temporal Client or the CLI to a closed Workflow Execution fails with a gRPC `NOT_FOUND` error whose message is `workflow execution already completed`.
It fails as soon as the Workflow Execution closes, not when its [Retention Period](/temporal-service/temporal-server#retention-period) ends.
Each SDK reports this with the same error it uses for a Workflow Execution that doesn't exist.
See the message handler troubleshooting section for your SDK, such as [Go](/develop/go/workflows/message-passing#troubleshooting) or [Python](/develop/python/workflows/message-passing#message-handler-troubleshooting).

A Signal sent from another Workflow fails the same way.
The sending Workflow gets a Signal failure with the cause `EXTERNAL_WORKFLOW_EXECUTION_NOT_FOUND`.

Handle the error where you send the Signal instead of checking the Workflow Execution's status first, because the Workflow Execution can close between the check and the Signal.
If the Signal should start a new Workflow Execution when none is running, use [Signal-With-Start](#signal-with-start).

An Update sent to a closed Workflow Execution gets the same `NOT_FOUND` error.
For an Update that arrives while the Workflow Execution is closing, see [Finishing handlers before the Workflow completes](/handling-messages#finishing-message-handlers).

### Sending Updates {/* #sending-updates */}

:::note

To use the Workflow Update feature in versions prior to v1.25.0, it must be manually enabled.

Set the [frontend.enableUpdateWorkflowExecution](https://github.com/temporalio/temporal/blob/main/common/dynamicconfig/constants.go) and [frontend.enableUpdateWorkflowExecutionAsyncAccepted](https://github.com/temporalio/temporal/blob/main/common/dynamicconfig/constants.go) dynamic config values to `true`.

For example, with the Temporal CLI, run these commands:

```command
temporal server start-dev --dynamic-config-value frontend.enableUpdateWorkflowExecution=true
temporal server start-dev --dynamic-config-value frontend.enableUpdateWorkflowExecutionAsyncAccepted=true
```

:::

Updates can be sent from a Temporal Client or the Temporal CLI to a Workflow Execution. This call is synchronous and will call into the corresponding Update handler. If you’d rather make an asynchronous request, you should use Signals.

In most languages (except Go), you may call `executeUpdate` to complete an Update and get its result.

Alternatively, to start an Update, you may call `startUpdate` and pass in the Workflow Update Stage as an argument. You have two choices on what to await:

- Accepted - wait until the Worker is contacted, which ensures that the Update is persisted. See [Update Validators](/handling-messages#update-validators) for more information.
- Completed - wait until the handler finishes and returns a result. (This is equivalent to `executeUpdate`.)

The start call will give you a handle you can use to track the Update, determine whether it was Accepted, and ultimately get its result or an error.

If you want to send an Update to another Workflow such as a Child Workflow from within a Workflow, you should do so within an Activity and use the Temporal Client as normal.

There are limits on the total number of Updates that may occur during a Workflow Execution run, and also on the number of concurrent in-progress Updates that a Workflow Execution may have.
Use [Update Validators](/handling-messages#update-validators) and [Update IDs](/handling-messages#exactly-once-message-processing) to stay within the system limits in both [Cloud](/evaluate/cloud/limits#per-workflow-execution-update-limits) and [Self-Hosted](/self-hosted-guide/defaults).

<RelatedReadContainer>
    <RelatedReadItem path="/develop/go/workflows/message-passing#send-update-from-client" text="Send Updates in Go" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#send-update-from-client" text="Send Updates in Java" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#send-update-from-client" text="Send Updates in PHP" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#send-update-from-client" text="Send Updates in Python" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#send-update-from-client" text="Send Updates in TypeScript" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#send-update-from-client" text="Send Updates in .NET" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#send-update-from-client" text="Send Updates in Ruby" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#send-update-from-client" text="Send Updates in Rust" archetype="feature-guide" />
</RelatedReadContainer>

#### Update-With-Start {/* #update-with-start */}

:::tip

For open source server users, Temporal Server version [Temporal Server version 1.28](https://github.com/temporalio/temporal/releases/tag/v1.28.0) is recommended.

:::

Update-with-Start sends an Update request, starting a Workflow if necessary.
A [`WorkflowIDConflictPolicy`](/workflow-execution/workflowid-runid#workflow-id-conflict-policy) must be specified.
Workflow ID and Update ID can be used as idempotency keys as follows:

- If the Workflow exists and you provided an Update ID, and the Update exists in the latest Workflow Run, then Update-With-Start attaches to the existing Update (regardless of `WorkflowIDConflictPolicy`)
  - If the Workflow is closed, it attaches only if the Update has completed.
- Otherwise it uses [`WorkflowIDConflictPolicy`](/workflow-execution/workflowid-runid#workflow-id-conflict-policy) and [`WorkflowIDReusePolicy`](/workflow-execution/workflowid-runid#workflow-id-reuse-policy) as usual to determine whether to start a Workflow, and then starts a new Update immediately.

Update-With-Start is great for latency-sensitive use cases:

- **Lazy Initialization** -
  Instead of making separate Start Workflow and Update Workflow calls, Update-With-Start allows you to send them together in a single roundtrip.
  For example, a shopping cart can be modeled using Update-With-Start.
  Updates let you add and remove items from the cart.
  Update-With-Start lets the customer start shopping, whether the cart already exists or they've just started shopping.
  It ensures the cart, modeled by a Workflow Execution, exists before applying any Update that changes the state of items within the cart.
  Set your `WorkflowIDConflictPolicy` to `USE_EXISTING` for this pattern.
- **Early Return** -
  Using Update-With-Start you can begin a new Workflow Execution and synchronously receive a response, while the Workflow Execution continues to run to completion.
  For example, you might model a payment process using Update-With-Start.
  This allows you to send the payment validation results back to the client synchronously, while the transaction Workflow continues in the background.
  Set your `WorkflowIDConflictPolicy` to `FAIL` and use a unique Update ID for this pattern if you want to assert it does not reuse an existing Workflow.

:::caution

Unlike Signal-with-Start - Update-With-Start is _not_ atomic.
If the Update can't be delivered, for example, because there's no running Worker available, a new Workflow Execution will still start.
The SDKs will retry the Update-With-Start request, but there is no guarantee that the Update will succeed.

:::

<RelatedReadContainer>
    <RelatedReadItem path="/develop/go/workflows/message-passing#update-with-start" text="Update-With-Start with the Go SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#update-with-start" text="Update-With-Start with the Java SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#update-with-start" text="Update-With-Start with the PHP SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#update-with-start" text="Update-With-Start with the Python SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#update-with-start" text="Update-With-Start with the TypeScript SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#update-with-start" text="Update-With-Start with the .NET SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#update-with-start" text="Update-With-Start with the Ruby SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#update-with-start" text="Update-With-Start with the Rust SDK" archetype="feature-guide" />
</RelatedReadContainer>

### Sending Queries {/* #sending-queries */}

Queries can be sent from a Temporal Client or the Temporal CLI to a Workflow Execution--even if this Workflow has Completed. This call is synchronous and will call into the corresponding Query handler.
You can also send a built-in "Stack Trace Query" for debugging.

<RelatedReadContainer>
    <RelatedReadItem path="/cli/command-reference/workflow#query" text="Send a Query using the Temporal CLI" archetype="feature-guide" />
    <RelatedReadItem path="/develop/go/workflows/message-passing#send-query" text="Send a Query with the Go SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#send-query" text="Send a Query with the Java SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#send-query" text="Send a Query with the PHP SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#send-query" text="Send a Query with the Python SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#send-query" text="Send a Query with the TypeScript SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#send-query" text="Send a Query with the .NET SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#send-query" text="Send a Query with the Ruby SDK" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#send-query" text="Send a Query with the Rust SDK" archetype="feature-guide" />
</RelatedReadContainer>

#### Stack trace Query {/* #stack-trace-query */}

In many SDKs, the Temporal Client exposes a predefined `__stack_trace` Query that returns the call stack of all the threads owned by that Workflow Execution.
This is a great way to troubleshoot a Workflow Execution in production.
For example, if a Workflow Execution has been stuck at a state for longer than an expected period of time, you can send a `__stack_trace` Query to return the current call stack.
The `__stack_trace` Query name does not require special handling in your Workflow code.

:::note

Stack Trace Queries are available only for running Workflow Executions.

:::

### How Queries and Updates reach a Worker {/* #message-delivery-latency */}

A Query or an Update returns only after the Temporal Service delivers it to a Worker.
A Task Queue backlog delays that delivery only in some cases, depending on whether a Worker has the Workflow Execution
cached and whether a Workflow Task is already pending.

When a Worker has the Workflow Execution in its cache, the Temporal Service sends Queries and Updates for that Workflow
Execution to that Worker's [Sticky Queue](/sticky-execution), so they don't wait in the Task Queue's backlog.
If that Worker doesn't pick up the Query or Update in time, the Temporal Service sends it to the Task Queue instead.
See [How Sticky Execution works](/sticky-execution#how-sticky-execution-works) for the timeout.

A Query waits for any Workflow Task that's already pending or running for the Workflow Execution, including time that
Workflow Task spends in the backlog, so the Query result reflects the Events that arrived before it.
When no Workflow Task is pending, the Temporal Service doesn't add the Query to the backlog.
It [sync matches](/task-queue#task-queue) the Query to a Worker that polls with a free Workflow Task slot, ahead of
backlog Tasks with the same or lower Priority.

The Temporal Service delivers each Update in a Workflow Task.
If a Workflow Task is already scheduled, the Update goes out with it.
Otherwise the Temporal Service [schedules a new one](/tasks#when-workflow-tasks-scheduled).
When no Worker has the Workflow Execution cached, that Workflow Task goes to the Task Queue.
If no Worker is polling at that moment, the Workflow Task joins the backlog.
Its place there depends on [Priority and Fairness](/develop/task-queue-priority-fairness).

When a Query or an Update reaches a Worker that doesn't have the Workflow Execution cached, the Worker replays the
Event History before it responds.
Long Event Histories and slow Data Converters make replay take longer.
See [High `workflow_task_replay_latency`](/troubleshooting/performance-bottlenecks#high-workflow_task_replay_latency).

You can keep Query and Update latency low in these ways:

- Size the Workflow cache so the Workflow Executions you Query or Update stay cached.
  Watch the [cache hit, miss, and eviction metrics](/troubleshooting/performance-bottlenecks#caching), and tune the
  cache as described in [Workflow cache tuning](/develop/worker-performance/workflow-cache).
- Run enough Workers to keep Workflow Task schedule-to-start latency near zero.
  See [Workflow Task schedule-to-start latency elevated](/troubleshooting/worker-capacity#workflow-task-schedule-to-start-latency-elevated).
- Give latency-sensitive Workflow Executions a higher [Priority](/develop/task-queue-priority-fairness#task-queue-priority).
  Their Workflow Tasks, Queries, and Updates then reach Workers ahead of lower-priority Tasks.
