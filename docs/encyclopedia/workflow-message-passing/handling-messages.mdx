---
id: handling-messages
title: Handling Signals, Queries, & Updates
description: Signals, Queries, and Updates facilitate interactions with Workflow Executions.
slug: /handling-messages 
tags:
- Concepts
- Signals
- Queries
- Updates
- Messages
---

import { RelatedReadContainer, RelatedReadItem, CaptionedImage } from '@site/src/components';

When Signals, Updates, and Queries arrive at your Workflow, the handlers for these messages will operate on the current state of your Workflow and can use the fields you have set.
In this section, we’ll give you an overview of how messages work with Temporal and cover how to write correct and robust handlers by covering topics like atomicity, guaranteeing completion before the Workflow exits, exceptions, and idempotency.

## Handling messages {/* #handling-messages */}

### Message handler concurrency {/* #message-handler-concurrency */}

If your Workflow receives messages, you may need to consider how those messages interact with one another or with the main Workflow method.
Behind the scenes, Temporal is running a loop that looks like this:

<CaptionedImage
    src="/img/info/messages-workflow-loop.png"
    title="Diagram that shows the execution ordering of Workflows" />

Every time the Workflow wakes up--generally, it wakes up when it needs to--it will process messages in the order they were received, followed by making progress in the Workflow’s main method.

This execution is on a single thread–while this means you don’t have to worry about parallelism, you do need to worry about concurrency if you have written Signal and Update handlers that can block. These can run interleaved with the main Workflow and with one another, resulting in potential race conditions. These methods should be made reentrant.

#### Initializing the Workflow first {/* #workflow-initializers */}

Initialize your Workflow's state before handling messages.
This prevents your handler from reading uninitialized instance variables.

To see why, refer to the [diagram](#message-handler-concurrency).
It shows that your Workflow processes messages before the first run of your Workflow's main method.

The message handler runs first in several scenarios, such as:

- When using [Signal-with-Start](/sending-messages#signal-with-start).
- When your Worker experiences delays, such as when the Task Queue it polls gets backlogged.
- When messages arrive immediately after a Workflow continues as new but before it resumes.

For all languages except Go, Rust, and TypeScript, use your constructor to set up state.
Annotate your constructor as a Workflow Initializer and take the same arguments as your Workflow's main method.

In Rust, the Workflow input is passed to either the `#[init]` method or `#[run]`, not both.
If `#[init]` takes an input parameter, don't declare one on `#[run]`.

Note that you can't make blocking calls from your constructor.
If you need to block, make your Signal or Update handler [wait](#waiting) for an initialization flag.

In Go and TypeScript, register any message handlers only after completing initialization.

### Message handler patterns {/* #message-handler-patterns */}

Here are several common patterns for write operations, Signal and Update handlers. They don't apply to pure read operations, that is Queries or [Update Validators](/handling-messages#update-validators):

- Returning immediately from a handler
- Waiting for the Workflow to be ready to process them
- Kicking off activities and other asynchronous tasks
- Injecting work into the main Workflow
- Finishing handlers before the Workflow completes
- Ensuring your messages are processed exactly once

#### Synchronous handlers

Synchronous handlers don’t kick off any long-running operations or otherwise block. They're guaranteed to run atomically.

#### Waiting {/* #waiting */}

A Signal or Update handler can block waiting for the Workflow to reach a certain state using a Wait Condition. See the links below to find out how to use this with your SDK.

#### Running asynchronous tasks

Sometimes, you need your message handler to wait for long-running operations such as executing an Activity. When this happens, the handler will yield control back to [the loop](#message-handler-concurrency). This means that your handlers can have race conditions if you’re not careful.
You can guard your handlers with concurrency primitives like mutexes or semaphores, but you should use versions of these primitives provided for Workflows in most languages. See the links below for examples of how to use them in your SDK.

#### Inject work into the main Workflow {/* #injecting-work-into-main-workflow */}

Sometimes you want to process work provided by messages in the main Workflow. Perhaps you’d like to accumulate several messages before acting on any of them. For example, message handlers might put work into a queue, which can then be picked up and processed in an event loop that you yourself write.
This option is advanced, but it lets you control exactly when each message is processed. And if you serialize the handling of your messages inside your main Workflow, you can avoid using concurrency primitives like mutexes and semaphores. See the links above for how to do this in your SDK.

#### Finishing handlers before the Workflow completes {/* #finishing-message-handlers */}

You should generally finish running all handlers before the Workflow run completes or continues as new. For some Workflows, this means you should explicitly check to make sure that all the handlers have completed before finishing. You can await a condition called All Handlers Finished at the end of your Workflow.

If you don’t need to ensure that your handlers complete, you may specify your handler’s Handler Unfinished Policy as Abandon to turn off the warnings.

The Temporal Service doesn't drop a Signal that arrives while the Workflow is closing. If it receives a Signal while
the Worker is completing the Workflow Task that would complete, fail, or Continue-As-New the Workflow, it rejects that
Workflow Task's completion with an [Unhandled Command](/references/workflow-task-errors#unhandled-command) error and
discards the Task's Commands. The Worker then gets a
new Workflow Task that includes the Signal, which gives the Workflow a chance to process it before closing. In SDKs that
register a Signal handler, the handler runs in that Workflow Task. In the Go SDK, the Signal goes to the Signal Channel,
and the Workflow must drain the channel before it returns or the Signal is lost.

If the main Workflow processes Signals from a queue or channel, check that it's empty in the same Workflow Task that
closes the Workflow. Don't wait on anything, such as a Timer or an Activity, between that check and the return. A Signal
that arrives during the wait is delivered, but the Workflow has already decided to close and doesn't process it.

An Update that arrives while the Workflow is closing doesn't delay the close. What the client gets depends on whether
the Workflow accepted the Update before the run closed:

- If the run continues as new before accepting the Update, the client gets a retryable
  [busy Workflow](/references/workflow-task-errors#resource-exhausted-cause-busy-workflow) error. Retry the Update with
  the Workflow ID and no Run ID, and it goes to the new run. A retry that names the old Run ID targets the closed run.
- If the run closes any other way before accepting the Update, the client gets a `NOT_FOUND` error.
- If the run closes after accepting the Update but before its handler finishes, the client gets an Update failure of
  type `AcceptedUpdateCompletedWorkflow`. This applies whatever the handler's Handler Unfinished Policy is.

See the links below for how to ensure handlers are finished in your SDK.

#### Message IDs and handling Continue-As-New {/* #exactly-once-message-processing */}

Usually, you'll want your message handlers to run exactly once--to be idempotent--in cases where the same Signal or Update is delivered twice. For Updates, Temporal handles this for you on the server, by deduplicating according to the Update ID. The Update ID is set automatically to a UUID, but you can set it yourself.

For Signals, you should use a custom idempotency key that you send as part of your own signal inputs, implementing the deduplication in your Workflow code.

However, if you are using Updates with [Continue-As-New](/workflow-execution/continue-as-new) you should implement the deduplication in your Workflow code, since Update ID deduplication by the server is per Workflow run.

:::info

In addition to these application-level identifiers, both Signals and Updates automatically use request IDs to deduplicate retried client calls. You do not need to do anything to enable this.

:::

See the links below for examples of handling idempotency and Continue-As-New in your SDK.

#### Authoring message handler patterns

See examples of the above patterns.

<RelatedReadContainer>
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing" text="Author message handler patterns in .NET" archetype="feature-guide" />
    <RelatedReadItem path="/develop/go/workflows/message-passing#message-handler-patterns" text="Author message handler patterns in Go" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing" text="Author message handler patterns in Java" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing" text="Author message handler patterns in PHP" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#message-handler-patterns" text="Author message handler patterns in Python" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#message-handler-patterns" text="Author message handler patterns in TypeScript" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#message-handler-patterns" text="Author message handler patterns in Ruby" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#message-handler-patterns" text="Author message handler patterns in Rust" archetype="feature-guide" />
</RelatedReadContainer>

### Update validators {/* #update-validators */}

When you define an Update handler, you may optionally define an Update Validator: a read operation that's responsible for accepting or rejecting the Update. You can use Validators to verify arguments or make sure the Workflow is ready to accept your Updates.

- If it accepts, the Update will become part of your Workflow’s history and the client will be notified that the operation has been Accepted. The Update handler will then run until it returns a value.
- If it rejects, the client will be informed that it was Rejected, and the Workflow will have no indication that it was ever requested, similar to a Query handler.

:::note

Like Queries, Validators are not allowed to block.

:::

Once the Update handler is finished and has returned a value, the operation is considered Completed.

<RelatedReadContainer>
    <RelatedReadItem path="/develop/go/workflows/message-passing#updates" text="Validate updates in Go" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#updates" text="Validate updates in Java" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#updates" text="Validate updates in .NET" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#updates" text="Validate updates in Python" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#updates" text="Validate updates in TypeScript" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#handle-updates" text="Validate updates in PHP" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#updates" text="Validate updates in Ruby" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#updates" text="Validate updates in Rust" archetype="feature-guide" />
</RelatedReadContainer>

### Exceptions in message handlers {/* #exceptions */}

When throwing an exception in a message handler, you should decide whether to make it an [Application Failure](/references/failures#application-failure). The implications are different between Signals and Updates.

:::caution
The following content applies in every SDK except the Go SDK. See below.
:::

#### Exceptions in Signals

In Signal handlers, throw [Application Failures](/references/failures#application-failure) only for unrecoverable errors, because the entire Workflow will fail.
Similarly, allowing a failing Activity or Child Workflow to exhaust its retries, so that it throws an [Activity Failure](/references/failures#activity-failure) or [Child Workflow Failure](/references/failures#child-workflow-failure) will cause the entire Workflow to fail.
Note that for Activities, this will only happen if you change the default Activity [Retry Policy](/encyclopedia/retry-policies), since by default they retry forever.
If you throw any other exception, by default, it will cause a [Workflow Task Failure](/references/failures#workflow-task-failures). This means the Workflow will get stuck and will retry the handler periodically until the exception is fixed, for example by a code change.

#### Exceptions in Updates

Doing any of the following will fail the Update and cause the client to receive the error:

- Reject the Update by throwing any exception from your [Validator](/handling-messages#update-validators).
- Allow a failing Activity or Child Workflow to exhaust its retries, so that it throws an [Activity Failure](/references/failures#activity-failure) or [Child Workflow Failure](/references/failures#child-workflow-failure). Note that for Activities, this will only happen if you change the default Activity [Retry Policy](/encyclopedia/retry-policies), since by default they retry forever.
- Throw an [Application Failure](/references/failures#application-failure) from your Update handler.

Unlike with Signals, the Workflow will keep going in these cases.

If you throw any other exception, by default, it will cause a [Workflow Task Failure](/references/failures#workflow-task-failures). This means the Workflow will get stuck and will retry the handler periodically until the exception is fixed, for example by a code change or infrastructure coming back online. Note that this will cause a delay for clients waiting for an Update result.

#### Errors and panics in message handlers in the Go SDK

In Go, returning an error behaves like an [Application Failure](/references/failures#application-failure) in the other SDKs. Panics behave like non-Application Failure exceptions in other languages, in that they cause a [Workflow Task Failure](/references/failures#workflow-task-failures).

### Writing Signal handlers {/* #writing-signal-handlers */}

Use these links to see a simple Signal handler.

<RelatedReadContainer>
    <RelatedReadItem path="/develop/go/workflows/message-passing#signals" text="Handle Signals in Go" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#signals" text="Handle Signals in Java" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#signals" text="Handle Signals in Python" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#signals" text="Handle Signals in TypeScript" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#signals" text="Handle Signals in .NET" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#handle-signal" text="Handle Signals in PHP" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#signals" text="Handle Signals in Ruby" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#signals" text="Handle Signals in Rust" archetype="feature-guide" />
</RelatedReadContainer>

### Writing Update handlers {/* #writing-update-handlers */}

Use these links to see a simple update handler.

<RelatedReadContainer>
    <RelatedReadItem path="/develop/go/workflows/message-passing#updates" text="Handle Updates in Go" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#updates" text="Handle Updates in Java" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#updates" text="Handle Updates in Python" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#updates" text="Handle Updates in TypeScript" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#updates" text="Handle Updates in .NET" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#handle-updates" text="Handle Updates in PHP" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#updates" text="Handle Updates in Ruby" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#updates" text="Handle Updates in Rust" archetype="feature-guide" />
</RelatedReadContainer>

### Writing Query handlers {/* #writing-query-handlers */}

Author queries using these per-language guides.

<RelatedReadContainer>
    <RelatedReadItem path="/develop/go/workflows/message-passing#queries" text="Handle Queries in Go" archetype="feature-guide" />
    <RelatedReadItem path="/develop/java/workflows/message-passing#queries" text="Handle Queries in Java" archetype="feature-guide" />
    <RelatedReadItem path="/develop/python/workflows/message-passing#queries" text="Handle Queries in Python" archetype="feature-guide" />
    <RelatedReadItem path="/develop/typescript/workflows/message-passing#queries" text="Handle Queries in TypeScript" archetype="feature-guide" />
    <RelatedReadItem path="/develop/dotnet/workflows/message-passing#queries" text="Handle Queries in .NET" archetype="feature-guide" />
    <RelatedReadItem path="/develop/php/workflows/message-passing#handle-query" text="Handle Queries in PHP" archetype="feature-guide" />
    <RelatedReadItem path="/develop/ruby/workflows/message-passing#queries" text="Handle Queries in Ruby" archetype="feature-guide" />
    <RelatedReadItem path="/develop/rust/workflows/message-passing#queries" text="Handle Queries in Rust" archetype="feature-guide" />
</RelatedReadContainer>
