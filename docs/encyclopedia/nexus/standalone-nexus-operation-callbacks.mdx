---
id: standalone-nexus-operation-callbacks
title: Completion callbacks for Standalone Nexus Operations
sidebar_label: Standalone Operation Callbacks
description: Completion callbacks invoke a Nexus Operation on a Worker when a Standalone Nexus Operation closes, passing its result or failure and any source context.
toc_max_heading_level: 4
slug: /nexus/standalone-operation-callbacks
tags:
  - Nexus
  - Concepts
---

import { ReleaseNoteHeader } from '@site/src/components';

<ReleaseNoteHeader type="prerelease" languages={["Python", "TypeScript", ".NET"]} guidePath="nexus/standalone-operations">
  APIs are experimental and may be subject to backwards-incompatible changes.
</ReleaseNoteHeader>

A [Standalone Nexus Operation](/standalone-nexus-operation) can carry completion callbacks.
When the Operation closes for any reason, such as succeeding, failing, or timing out, the Temporal Service delivers its result or failure to each completion callback, so the code that started it doesn't have to poll for the outcome.

Completion callbacks require Python SDK 1.38.0, TypeScript SDK 1.28.0, or .NET SDK 1.23.0 or later.
The Go and Java SDKs don't support them.

## When to use completion callbacks {/* #when-to-use */}

Use a completion callback to durably run one more step after a Standalone Nexus Operation without wrapping the Operation in a Workflow.
For example, post the result to a webhook, send a notification, or clean up after a failure.
Calling a Nexus Operation from a completion callback doesn't cost an [Action](/evaluate/cloud/actions), while starting a Workflow to process the result does.

When the caller needs to coordinate more than one step around the Operation, call it from a [Workflow](/workflows) instead.
See [Choosing a Nexus approach](/nexus/choosing-an-approach).

## How completion callbacks work {/* #how-it-works */}

You attach completion callbacks in the options you pass when you start the Operation.
One start request can carry more than one completion callback.

Each completion callback has its own lifecycle.
A completion callback starts in the `Standby` state while the Operation is executing.
When the Operation closes, the completion callback moves to `Scheduled` while the Temporal Service calls it.
If a delivery attempt fails, the completion callback moves to another state, such as `BackingOff`, until the next attempt.
The Temporal Service retries delivery with no limit on attempts, until delivery succeeds, fails with a non-retryable error, or the Operation reaches the end of its [Retention Period](/temporal-service/temporal-server#retention-period).

To see the state of each completion callback, open the Operation in the Temporal UI.
To get it programmatically, call the `DescribeNexusOperationExecution` gRPC API and read `completion_callbacks` in the response.
The SDKs' describe methods don't return completion callback state.

### Add completion callbacks to a running Operation {/* #use-existing */}

To add completion callbacks to a running Operation, send a start request with the Operation's ID, the ID conflict policy `USE_EXISTING`, and the new completion callbacks.
The Temporal Service adds them to the running Operation instead of starting a new one.
They receive the result when the Operation closes.

## Handle the completion on a Worker {/* #handler */}

When you create a completion callback, set the Task Queue, Nexus Service, and Operation to call.
When the Standalone Nexus Operation closes, the completion callback starts that Operation on the Task Queue, and a Worker polling it in the same Namespace runs it.

:::note

A completion callback can call a Nexus Operation only in the Standalone Nexus Operation's own Namespace, so it takes a Task Queue name instead of a [Nexus Endpoint](/nexus/endpoints).

:::

Register the target as an ordinary Nexus Operation on the Worker.
The only difference is its signature: it takes an `OnCompleteRequest`, which carries the source Operation's result or failure, and returns an empty `OnCompleteResponse` to confirm delivery.
To accept the output of any source Operation, use your SDK's raw value type for the result.

Like any Nexus Operation handler, a completion callback handler must finish within the [10-second handler deadline](/evaluate/cloud/limits#nexus-operation-request-timeout).
Do short work in the handler itself, and start a Workflow or Activity for longer work.
The completion callback succeeds as soon as the handler returns, without waiting for any Workflow or Activity it started to finish.
A completion callback doesn't return a value, so get the work's result from the Workflow or Activity itself.

The Temporal Service retries delivery if the handler times out or returns a [retryable error](/nexus/error-handling), so the handler can run more than once with the same result.
Make it [idempotent](/nexus/operations#at-least-once-execution-semantics-and-idempotency).

### Pass context to the handler {/* #source-context */}

To give the handler information the result doesn't carry, such as the customer who placed the order, set a source context value when you start the Operation.
The handler receives it unchanged in `OnCompleteRequest`.
The SDK encodes the source context with the client's [Data Converter](/dataconversion).

By default, a source context can be up to 1 MiB, and the total size of all attached completion callbacks on an execution cannot be more than 2 MiB.
On a self-hosted Temporal Service, change these limits with the `callback.nexusHandler.sourceContext.maxSize` and `callback.totalMaxSizePerExecution` dynamic config settings.

## Enable completion callbacks {/* #enable */}

Temporal Cloud supports completion callbacks.

On a self-hosted Temporal Service, completion callbacks are off by default. {/* TODO: add the Server version (expected v1.33.0) once it's released */}
To turn them on, add `"nexusHandler"` to the `nexusoperation.enabledCallbackKinds` dynamic config setting:

```yaml
nexusoperation.enabledCallbackKinds:
  - value: ["nexusHandler"]
```

For local development, install the [v1.10.5-nexus-handler-callbacks Temporal CLI pre-release](https://github.com/temporalio/cli/releases/tag/v1.10.5-nexus-handler-callbacks), which turns on completion callbacks by default.
If a Nexus Operation, including a completion callback's handler, is backed by a [Nexus Standalone Activity](/nexus/standalone-activity), also set the `activity.enableCallbacks` dynamic config setting to `true`.
