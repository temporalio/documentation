---
id: glossary
title: Glossary
description: Temporal Platform terms such as Workflow, Activity, Worker, and Namespace, plus distributed systems concepts such as retries, sagas, and fault tolerance.
sidebar_position: 13
toc_max_heading_level: 4
tags:
  - Reference
---

This glossary defines the terms used in [Temporal Platform](/temporal) documentation and the distributed systems
concepts that Temporal implements. Most terms link to the page that covers them in depth.

#### [Action](/cloud/pricing#action)

An Action is the fundamental pricing unit in Temporal Cloud. Temporal Actions are the building blocks for Workflow
Executions. When you execute a Temporal Workflow, its Actions create the ongoing state and progress of your Temporal
Application.

<!-- _Tags: [term](/tags/term), [pricing](/tags/pricing), [temporal-cloud](/tags/temporal-cloud), [explanation](/tags/explanation)_ -->

#### [Actions per second (APS)](/evaluate/cloud/limits#actions-per-second)

Actions per second (APS) is the rate limit that each Temporal Cloud Namespace enforces. It counts the Actions, such as
starting or signaling a Workflow, performed per second in that Namespace.

<!-- _Tags: [term](/tags/term), [pricing](/tags/pricing), [temporal-cloud](/tags/temporal-cloud), [explanation](/tags/explanation)_ -->

#### [Activity](/activities)

An Activity is a function that performs a single, well-defined action, such as calling an API or writing to a database.
It runs as a step in a Workflow or as a [Standalone Activity](#standalone-activity). In conversation, "Activity" can
mean an Activity Type, Activity Definition, or Activity Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Activity Definition](/activity-definition)

An Activity Definition is the code that defines the constraints of an Activity Task Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Activity Execution](/activity-execution)

An Activity Execution is the full chain of Activity Task Executions.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Activity Heartbeat](/encyclopedia/detecting-activity-failures#activity-heartbeat)

An Activity Heartbeat is a ping from the Worker that is executing the Activity to the Temporal Service.

Each ping informs the Temporal Service that the Activity Execution is making progress and the Worker has not crashed.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Activity ID](/activity-execution#activity-id)

An Activity ID is a unique identifier for an Activity Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Activity Task](/tasks#activity-task)

An Activity Task contains the context needed to make an Activity Task Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Activity Task Execution](/tasks#activity-task-execution)

An Activity Task Execution is a Worker's run of an Activity Definition, using the context provided by an Activity Task.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Activity Type](/activity-definition#activity-type)

An Activity Type is the mapping of a name to an Activity Definition.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Archival](/temporal-service/archival)

Archival is a feature specific to a Self-hosted Temporal Service that automatically backs up Event Histories from
Temporal Service persistence to a custom blob store after the Closed Workflow Execution retention period is reached.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Asynchronous Activity Completion](/activity-execution#asynchronous-activity-completion)

Asynchronous Activity Completion is a feature that lets an Activity Function return without completing the Activity
Execution. A Temporal Client in any process can then Heartbeat the Activity Execution and complete it with a
result.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Audit Logging](/cloud/audit-logs)

Audit Logging is a feature that provides forensic access information for accounts, users, and Namespaces.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [temporal-cloud](/tags/temporal-cloud), [operations](/tags/operations)_ -->

#### [Authorizer Plugin](/self-hosted-guide/security#authorizer-plugin)

The Authorizer Plugin is a pluggable component of a self-hosted Temporal Service that decides whether to allow each
incoming API call. Its single `Authorize` method receives information about the API call, along with the role and
permission claims of the caller.

<!-- _Tags: [term](/tags/term)_ -->

#### [Availability Zone](/cloud/high-availability)

An Availability Zone is an isolated data center within a cloud provider's region, with independent power, networking,
and cooling. Temporal Cloud replicates each standard Namespace across three Availability Zones, which is the basis of
the availability commitment in the Temporal Cloud [SLA](https://temporal.io/sla).

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Child Workflow](/child-workflows)

A Child Workflow Execution is a Workflow Execution that is spawned from within another Workflow.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [child-workflow](/tags/child-workflow)_ -->

#### [Checkpointing](/encyclopedia/event-history)

Checkpointing is saving a process's progress so that work can resume from that point after a failure. Temporal records
each step of a Workflow Execution in its Event History. After a failure, a Worker replays that history to restore the
Workflow's state and continues from where it stopped, so Workflow code needs no checkpoints of its own. Inside a
long-running Activity, save progress in [Heartbeat](#activity-heartbeat) details so a retry can resume from the last
checkpoint.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Claim Mapper](/self-hosted-guide/security#claim-mapper)

The Claim Mapper is a pluggable component that extracts Claims from JSON Web Tokens (JWTs).

<!-- _Tags: [term](/tags/term)_ -->

#### [Codec Server](/codec-server)

A Codec Server is an HTTP server that uses your custom Payload Codec to encode and decode your data remotely through
endpoints.

<!-- _Tags: [term](/tags/term)_ -->

#### [Command](/workflow-execution#command)

A Command is a requested action issued by a Worker to the Temporal Service after a Workflow Task Execution completes.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Compensating action](/design-patterns/saga-pattern)

A compensating action is a step that undoes the effect of a completed step when a later step in a multi-step process
fails. In the [Saga pattern](#saga-pattern), compensations run in reverse order of the steps they undo.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Continue-As-New](/workflow-execution/continue-as-new)

Continue-As-New is the mechanism by which all relevant state is passed to a new Workflow Execution with a fresh Event
History.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [continue-as-new](/tags/continue-as-new)_ -->

#### [Core SDK](https://temporal.io/blog/why-rust-powers-core-sdk)

The Core SDK is a shared common core library used by several Temporal SDKs. Written in Rust, the Core SDK provides
complex concurrency management and state machine logic among its standout features. Centralizing development enables the
Core SDK to support quick and reliable deployment of new features to existing SDKs, and to more easily add new SDK
languages to the Temporal ecosystem.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [continue-as-new](/tags/continue-as-new)_ -->

#### [Custom Data Converter](/default-custom-data-converters#custom-data-converter)

A custom Data Converter extends the default Data Converter with custom logic for Payload conversion or Payload
encryption.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Data Converter](/dataconversion)

A Data Converter is a Temporal SDK component that serializes and encodes data entering and exiting a Temporal Service.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Default Data Converter](/default-custom-data-converters#default-data-converter)

The default Data Converter is the Data Converter a Temporal SDK uses unless you configure a custom one. It converts
objects into bytes using a series of Payload Converters.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Delay Workflow Execution](/workflow-execution/timers-delays)

Delay Workflow Execution is a feature that waits for a set duration, the Start Delay, before starting a Workflow
Execution. If the Workflow receives a Signal-With-Start or Update-With-Start during the delay, it dispatches a Workflow
Task and skips the rest of the delay.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [delay-workflow](/tags/delay-workflow)_ -->

#### [Dual Visibility](/dual-visibility)

Dual Visibility is a feature, specific to a Self-hosted Temporal Service, that lets you set a secondary Visibility store
in your Temporal Service to facilitate migrating your Visibility data from one database to another.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [filtered-lists](/tags/filtered-lists), [visibility](/tags/visibility)_ -->

#### [Durable AI agent](/ai)

A durable AI agent is an AI agent whose loop of LLM calls, tool calls, and human approvals survives failures and long
waits. In Temporal, a Workflow runs the agent loop and each LLM call and tool call runs as an Activity, so the agent
resumes where it left off after a crash, a network timeout, or a multi-day wait for approval.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Durable Execution](/durable-execution)

Durable Execution is the guarantee that an operation's state and progress survive failures, so execution resumes where
it left off and continues until the operation completes. It lets you write code as though failures don't exist. In
Temporal, the operation is a Workflow Execution. Permanent failures require intervention; the Workflow Execution keeps
its progress while it waits for a fix.

<!-- _Tags: [temporal](/tags/temporal), [durable-execution](/tags/durable-execution), [term](/tags/term)_ -->

#### [Dynamic Handler](/dynamic-handler)

A Dynamic Handler is an unnamed Workflow, Activity, Signal, or Query handler that runs when no named handler matches the
call from the Server at runtime.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Event](/workflow-execution/event#event)

An Event is a record in a Workflow Execution's Event History. The Temporal Service creates Events in response to
Commands from the Workflow Execution and to external occurrences, such as a Signal.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Event-driven workflow](/encyclopedia/workflow-message-passing)

An event-driven workflow is a workflow that starts or advances in response to events, such as a message, a webhook, or a
user action. In Temporal, Signals and Updates deliver events to a running Workflow Execution, and
[Signal-With-Start](#signal-with-start) starts the Workflow Execution if it isn't running yet.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Event History](/workflow-execution/event#event-history)

An Event History is an append-only log of Events that represents the full state of a Workflow Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Failback](/cloud/high-availability)

A failback shifts Workflow Execution processing back to the region that was active before a failover, after Temporal
Cloud resolves the outage or incident that caused it.

#### [Failover](/cloud/high-availability)

A failover shifts Workflow Execution processing from an active Temporal Namespace region to a standby Temporal Namespace
region during outages or other incidents. Standby Namespace regions use replication to duplicate data and prevent data
loss during failover.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Fault tolerance](/durable-execution)

Fault tolerance is a system's ability to keep working correctly when a component fails. Temporal provides fault
tolerance through [Durable Execution](#durable-execution): when a Worker or process fails, another Worker resumes the
Workflow Execution from its last recorded state, and failed Activities are retried.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Failure](/references/failures)

A Failure is Temporal's representation of an error that occurs in the system.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Failure Converter](/failure-converter)

A Failure Converter converts error objects to proto Failures and back.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Failures](/references/failures)

A Failure is Temporal's representation of various types of errors that occur in the system.

<!-- _Tags: [failure](/tags/failure), [explanation](/tags/explanation), [term](/tags/term)_ -->

#### [Frontend Service](/temporal-service/temporal-server#frontend-service)

The Frontend Service is a stateless gateway service that exposes a strongly typed Proto API. The Frontend Service is
responsible for rate limiting, authorizing, validating, and routing all inbound calls.

<!-- _Tags: [term](/tags/term)_ -->

#### [General Availability](/evaluate/product-release-stages#general-availability)

General Availability is the release stage for features that are fully developed, tested, and available to everyone,
with no further changes anticipated.

<!-- _Tags: [product-release-stages](/tags/product-release-stages), [term](/tags/term)_ -->

#### [Global Namespace](/global-namespace)

A Global Namespace is a Namespace that duplicates data from an active [Temporal Service](#temporal-service) to a standby
Service, using replication to keep both Namespaces in sync. When service to the active Temporal Service is compromised,
for example by network congestion, a [failover](#failover) transfers control from the active to the standby Service.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Heartbeat Timeout](/encyclopedia/detecting-activity-failures#heartbeat-timeout)

A Heartbeat Timeout is the maximum time between Activity Heartbeats.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [timeouts](/tags/timeouts)_ -->

#### [High Availability](/cloud/high-availability/)

High availability is a system's ability to stay operational with minimal downtime. It uses redundancy and failover to
handle failures, so end users aren't affected by incidents. Temporal Cloud's availability commitments are in its Service
Level Agreement ([SLA](https://temporal.io/sla)).

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [timeouts](/tags/timeouts)_ -->

#### [High Availability features](/cloud/high-availability#high-availability-features)

High Availability features automatically synchronize your data between a primary Namespace and its replica, keeping them
in sync. In case of an incident or an outage, Temporal will automatically failover your Namespace from the primary to
the replica. This supports high levels of business continuity, allowing Workflow Executions to continue with minimal
interruptions or data loss.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [timeouts](/tags/timeouts)_ -->

#### [History Service](/temporal-service/temporal-server#history-service)

The History Service is responsible for persisting Workflow Execution state and determining what to do next to progress
the Workflow Execution through History Shards.

<!-- _Tags: [term](/tags/term)_ -->

#### [History Shard](/temporal-service/temporal-server#history-shard)

A History Shard is the unit by which a Temporal Service scales concurrent Workflow Execution throughput. Each History
Shard maps to a single persistence partition.

<!-- _Tags: [term](/tags/term)_ -->

#### [Human-in-the-loop](/design-patterns/approval)

Human-in-the-loop is a pattern in which a Workflow waits for a person to review or approve work before it continues. A
Temporal Workflow can wait for that decision as long as needed without losing state, and receives it as a Signal or an
Update.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Idempotency](/activity-definition#idempotency)

Idempotency means an operation produces the same result whether it runs once or many times. Temporal retries failed
Activities, so design Activities to be idempotent: a retry must not charge a customer or ship an order twice.

<!-- _Tags: [term](/tags/term)_ -->

#### [List Filter](/list-filter)

A List Filter is the SQL-like string that is provided as the parameter to an advanced Visibility List API.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [filtered-lists](/tags/filtered-lists), [visibility](/tags/visibility)_ -->

#### [Local Activity](/local-activity)

A Local Activity is an Activity Execution that executes in the same process as the Workflow Execution that spawns it.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Matching Service](/temporal-service/temporal-server#matching-service)

The Matching Service is responsible for hosting external Task Queues for Task dispatching.

<!-- _Tags: [term](/tags/term)_ -->

#### [Memo](/workflow-execution#memo)

A Memo is a non-indexed user-supplied set of Workflow Execution metadata that is returned when you describe or list
Workflow Executions.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Multi-Cluster Replication](/self-hosted-guide/multi-cluster-replication)

Multi-Cluster Replication is a feature which asynchronously replicates Workflow Executions from active Clusters to other
passive Clusters, for backup and state reconstruction.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Multi-cloud Replication](/cloud/high-availability/enable)

Multi-cloud Replication replicates Workflows and metadata to a different cloud provider. This is
particularly beneficial for organizations required to be highly available across regions for compliance purposes.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Multi-region Replication](/cloud/high-availability/enable)

Multi-region Replication replicates Workflows and metadata to a different region that is not co-located with the primary
Namespace. This is particularly beneficial for organizations with multi-regional architectures or those required to be
highly available across regions for compliance purposes.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Namespace](/namespaces)

A Namespace is a unit of isolation within the Temporal Platform.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [NexGen](/nexus/nexgen)

NexGen is a code generator that produces typed models, runtime validators, and Nexus Service definitions in Go, Java,
Python, TypeScript, and .NET from one schema file. The handler and the caller each generate code from that file, so both
sides use the same types even when they're written in different languages.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### Nexus async completion callback

A Nexus async completion callback is the completion callback for an asynchronous Nexus Operation.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### Nexus Endpoint

A Nexus Endpoint is a reverse proxy that can serve one or more Nexus Services. It routes Nexus requests to a target
Namespace and Task Queue, that a Nexus Worker is polling. This allows service providers to present a clean service
contract and hide the underlying implementation, which may consist of many internal Workflows. Multiple Nexus Endpoints
can target the same Namespace.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### Nexus Machinery

The Nexus Machinery is the part of Temporal that guarantees at-least-once execution of Nexus Operations, with
state-machine-based invocation and completion callbacks. It uses [Nexus RPC](/glossary#nexus-rpc), a protocol designed
with Durable Execution in mind, to communicate across Namespace boundaries. Caller Workflows and Nexus handlers don't
have to use Nexus RPC directly, since the Temporal SDK provides the APIs to build, run, and use Nexus Services.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### Nexus Operation

A Nexus Operation is an arbitrary-duration operation, synchronous or asynchronous, that connects durable executions
within and across Namespaces, clusters, regions, and clouds. Unlike a traditional RPC, an asynchronous Nexus Operation
has an operation token that can be used to re-attach to a long-lived Nexus Operation, for example, one backed by a
Temporal Workflow. Nexus Operations support a uniform interface to get the status of an operation or its result,
receive a completion callback, or cancel the operation, all of which are integrated into the Temporal Platform.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### Nexus Operation Events

Nexus Operation Events are Events in the caller Workflow's Event History that show the state of an Operation, such as
`Nexus Operation Scheduled`, `Nexus Operation Started`, and `Nexus Operation Completed`.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### Nexus Operation handler

A Nexus Operation handler is the code in a Temporal Worker that runs a Nexus Operation. It's typically created with
Temporal SDK builder functions that hide Temporal primitives behind a service contract for others to use.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### Nexus Registry

The Nexus Registry manages Nexus Endpoints and provides lookup services for resolving Nexus requests at runtime. In the
open source version of Temporal, the Registry is scoped to a Temporal Service, while in Temporal Cloud, it is scoped to
an Account. Endpoint names must be unique within the Registry. When the Temporal Service dispatches a Nexus request, it
resolves the request's Endpoint to a Namespace and Task Queue through the Registry.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Nexus RPC](https://github.com/nexus-rpc/api/blob/main/SPEC.md)

Nexus RPC is a protocol designed with durable execution in mind. It supports arbitrary-duration Operations that extend
beyond a traditional RPC — a key underpinning to connect durable executions within and across Namespaces, clusters,
regions, and cloud boundaries.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### Nexus Service

A Nexus Service is a named collection of arbitrary-duration Nexus Operations that provide a microservice contract
suitable for sharing across team and application boundaries. Nexus Services are registered with a Temporal Worker that
is polling a Nexus Endpoint's target Namespace and Task Queue.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### Nexus Service contract

A Nexus Service contract is a shared code package, schema, or documentation that gives a caller the Service and
Operation names and the input and output types that each Operation accepts.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Nexus Standalone Activity](/nexus/standalone-activity)

A Nexus Standalone Activity is a Nexus Operation backed by a single Standalone Activity, which completes when that
Activity returns. Use it when the work behind an Operation is one durable step rather than a process: calling an
external API, running a computation, writing to another system.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Parent Close Policy](/parent-close-policy)

A Parent Close Policy determines what happens to a Child Workflow Execution when its Parent Workflow Execution changes
to a Closed status (Completed, Failed, Timed out).

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [child-workflow-executions](/tags/child-workflow-executions)_ -->

#### [Payload](/dataconversion#payload)

A Payload is the binary form of data, such as the input and output of Activities and Workflows.

<!-- _Tags: [term](/tags/term), [payloads](/tags/payloads), [explanation](/tags/explanation)_ -->

#### [Payload Codec](/payload-codec)

A Payload Codec transforms an array of Payloads into another array of Payloads.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Payload Converter](/payload-converter)

A Payload Converter serializes data, converting objects or values to bytes and back.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Pre-release](/evaluate/product-release-stages#pre-release)

Pre-release is the earliest release stage for a feature. Pre-release features may not be fully mature, can change or be
removed before General Availability, and are invite-only in Temporal Cloud.

<!-- _Tags: [product-release-stages](/tags/product-release-stages), [term](/tags/term)_ -->

#### [Public Preview](/evaluate/product-release-stages#public-preview)

Public Preview is the release stage between Pre-release and General Availability. Public Preview features are available
to everyone and recommended for production use, but may change before they become Generally Available.

<!-- _Tags: [product-release-stages](/tags/product-release-stages), [term](/tags/term)_ -->

#### [Query](/sending-messages#sending-queries)

A Query is a synchronous operation that is used to report the state of a Workflow Execution.

<!-- _Tags: [term](/tags/term), [queries](/tags/queries), [explanation](/tags/explanation)_ -->

#### [Remote data encoding](/remote-data-encoding)

Remote data encoding is the use of your custom Data Converter to decode (and encode) your Payloads remotely through
endpoints.

<!-- _Tags: [term](/tags/term), [queries](/tags/queries), [explanation](/tags/explanation)_ -->

#### [Replication lag](/cloud/metrics/openmetrics/metrics-reference#temporal_cloud_v1_replication_lag_p99)

Replication lag is the delay in transmitting Workflow updates and history events from the active region to the standby
region.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Requests per second (RPS)](/references/dynamic-configuration#service-level-rps-limits)

Requests per second (RPS) is a rate limit on requests to a Temporal Server service, such as the Frontend, History, or
Matching Service. It applies to both self-hosted Temporal and Temporal Cloud.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [temporal](/tags/temporal)_ -->

#### [Reset](/workflow-execution/event#reset)

A Reset terminates a Workflow Execution and creates a new Workflow Execution with the same Workflow Type and Workflow
ID. The new Workflow Execution starts from a copy of the Event History up to the reset point, so progress made after the
reset point is discarded.

<!-- _Tags: [term](/tags/term), [resets](/tags/resets), [explanation](/tags/explanation)_ -->

#### [Retention Period](/temporal-service/temporal-server#retention-period)

A Retention Period is how long the Temporal Service keeps a closed Execution, such as a Workflow Execution, and its data
in the persistence store.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Retry](/encyclopedia/retry-policies)

A retry is another attempt at a failed operation. Temporal retries failed Activities automatically. A Workflow
Execution doesn't retry unless you give it a [Retry Policy](#retry-policy).

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Retry Policy](/encyclopedia/retry-policies)

A Retry Policy is a collection of attributes that instructs the Temporal Server how to retry a failure of a Workflow
Execution or an Activity Task Execution. It sets the initial interval, how the interval grows between attempts
(backoff), the maximum interval, the maximum number of attempts, and the errors not to retry.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Run ID](/workflow-execution/workflowid-runid#run-id)

A Run ID is a globally unique, platform-level identifier for a Workflow Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Saga pattern](/design-patterns/saga-pattern)

The Saga pattern manages a distributed transaction across multiple services as a sequence of local transactions, each
with a [compensating action](#compensating-action) that undoes its effect if a later step fails.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Same-region Replication](/cloud/high-availability/enable)

Same-region Replication replicates Workflows and metadata to a separate cell within the same region as the primary
Namespace. It provides a reliable failover mechanism while maintaining deployment simplicity.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Schedule](/schedule)

A Schedule contains instructions for starting a Workflow Execution at specific times.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Schedule-To-Close Timeout](/encyclopedia/detecting-activity-failures#schedule-to-close-timeout)

A Schedule-To-Close Timeout is the maximum amount of time allowed for the overall Activity Execution, from when the
first Activity Task is scheduled to when the last Activity Task, in the chain of Activity Tasks that make up the
Activity Execution, reaches a Closed status.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [timeouts](/tags/timeouts)_ -->

#### [Schedule-To-Start Timeout](/encyclopedia/detecting-activity-failures#schedule-to-start-timeout)

A Schedule-To-Start Timeout is the maximum amount of time that is allowed from when an Activity Task is placed in a Task
Queue to when a Worker picks it up from the Task Queue. This timeout is non-retryable by design.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [timeouts](/tags/timeouts)_ -->

#### [Search Attribute](/search-attribute)

A Search Attribute is an indexed name used in List Filters to filter a list of Workflow Executions that have the Search
Attribute in their metadata.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [filtered-lists](/tags/filtered-lists), [visibility](/tags/visibility)_ -->

#### [Serverless Worker](/serverless-workers)

A Serverless Worker is a Temporal Worker that runs on serverless compute, such as AWS Lambda or GCP Cloud Run, instead
of a long-lived process. You configure a compute provider, and Temporal starts Workers when Tasks are waiting for Worker
capacity, so there's no always-on Worker infrastructure to provision or scale.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Side Effect](/workflow-execution/event#side-effect)

A Side Effect is a way to execute a short, non-deterministic code snippet, such as generating a UUID, that executes the
provided function once and records its result into the Workflow Execution Event History.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Signal](/sending-messages#sending-signals)

A Signal is an asynchronous request to a Workflow Execution.

<!-- _Tags: [term](/tags/term), [signals](/tags/signals), [explanation](/tags/explanation)_ -->

#### [Signal-With-Start](/sending-messages#signal-with-start)

Signal-With-Start starts and Signals a Workflow Execution, or just Signals it if it already exists.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Standalone Activity](/standalone-activity)

A Standalone Activity is an Activity Execution invoked outside of a Workflow, directly from a Temporal Client. It has a
separate ID space from Workflows and other Temporal primitives. Existing Activity Functions can be invoked as
Standalone with no code changes.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Start-To-Close Timeout](/encyclopedia/detecting-activity-failures#start-to-close-timeout)

A Start-To-Close Timeout is the maximum time allowed for a single Activity Task Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [timeouts](/tags/timeouts)_ -->

#### [State Transition](/workflow-execution#state-transition)

A State Transition is a unit of progress by a Workflow Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Sticky Execution](/sticky-execution)

Sticky Execution is a performance optimization that directs Workflow Tasks to the Worker that last processed Tasks for a
Workflow Execution, so that Worker can use the Workflow state it has cached.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Tag](/references/sdk-metrics)

A Tag is a key-value pair that a Temporal SDK or the Temporal Service attaches to an emitted metric, such as `namespace` or `task_queue`.
Once a metric is scraped by Prometheus or another OpenMetrics-compatible system, the same key-value pair is called a label.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Task](/tasks#task)

A Task is the context needed to make progress with a specific Workflow Execution or Activity Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Task Queue](/task-queue)

A Task Queue is a first-in, first-out queue that a Worker Process polls for Tasks.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Task Routing](/task-routing)

Task Routing is pairing a Task Queue with one or more Worker Processes, primarily for Activity Task Executions.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Task Token](/activity-execution#task-token)

A Task Token is a unique identifier for an Activity Task Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal](/temporal)

Temporal is a scalable and reliable runtime for durable function executions called Temporal Workflow Executions.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Application](/temporal#temporal-application)

A Temporal Application is a set of Workflow Executions.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal CLI](/cli) {/* #cli */}

The Temporal CLI is Temporal's command-line tool. Use it to run a local development server and to interact with a
Temporal Service or Temporal Cloud.

<!-- _Tags: [term](/tags/term), [cli](/tags/cli)_ -->

#### [Temporal Client](/encyclopedia/temporal-client)

A Temporal Client is the part of a Temporal SDK that provides APIs to communicate with a Temporal Service.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Cloud](/evaluate/cloud)

Temporal Cloud is a managed, hosted Temporal environment that provides a platform for Temporal Applications.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Cloud Account ID](/cloud/namespaces#temporal-cloud-account-id)

A Temporal Cloud Account ID is a unique identifier for a customer.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Cloud Namespace ID](/cloud/namespaces#temporal-cloud-namespace-id)

A Cloud Namespace ID is a globally unique identifier for a Namespace in Temporal Cloud.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Cloud Namespace name](/cloud/namespaces#temporal-cloud-namespace-name)

A Cloud Namespace name is a customer-supplied name for a Namespace in Temporal Cloud.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Cloud gRPC Endpoint](/cloud/namespaces#temporal-cloud-grpc-endpoint)

A Cloud gRPC Endpoint is a Namespace-specific address used to access Temporal Cloud from your code.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Cluster](/temporal-service)

The term "Temporal Cluster" is being phased out. Instead the term [Temporal Service](#temporal-service) is now being
used.

#### [Temporal Service](/temporal-service)

A Temporal Service is a Temporal Server paired with Persistence and Visibility stores.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Service configuration](/temporal-service/configuration)

Temporal Service configuration is the setup and configuration details of your Temporal Service, defined using YAML.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Cron Job](/cron-job)

A Temporal Cron Job is the series of Workflow Executions that occur when a Cron Schedule is provided in the call to
spawn a Workflow Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Operation Handler](/nexus/temporal-operation-handler)

The Temporal Operation Handler is a single handler type that backs a Nexus Operation with a Workflow, an Update, or an
Activity, and links every Execution back to the caller. What runs behind an Operation remains private to the handler,
so you can change it later without touching the contract or any caller.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Platform](/temporal#temporal-platform)

The Temporal Platform consists of a Temporal Service and Worker Processes.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal SDK](/encyclopedia/architecture/temporal-sdks)

A Temporal SDK is a language-specific library that offers APIs to construct and use a Temporal Client to communicate
with a Temporal Service, develop Workflow Definitions, and develop Worker Programs.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Server](/temporal-service/temporal-server)

The Temporal Server is a grouping of four horizontally scalable services.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Temporal Web UI](/web-ui)

The Temporal Web UI is a browser interface that shows Workflow Execution state and metadata for debugging. It ships with
every Temporal CLI release and is available with Temporal Cloud.

<!-- _Tags: [term](/tags/term), [web-ui](/tags/web-ui)_ -->

#### [Timer](/workflow-execution/timers-delays)

A Timer is a durable wait in a Workflow. Timers are persisted, so a Workflow waiting on a Timer resumes once the Worker
and Temporal Service are available, even if they were down when the Timer expired. Timer APIs keep the Workflow
Definition deterministic in its handling of time.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Update](/sending-messages#sending-updates)

An Update is a synchronous request to a Workflow Execution that runs an Update handler, which can change the Workflow's
state, and returns a result to the caller.

<!-- _Tags: [term](/tags/term), [updates](/tags/updates), [explanation](/tags/explanation)_ -->

#### [Visibility](/temporal-service/visibility)

Visibility is the set of subsystems and APIs in the Temporal Platform that let an operator view the Workflow Executions
that exist within a Temporal Service.

<!-- _Tags: [term](/tags/term)_ -->

#### [Worker](/workers#worker)

A Worker runs your Workflow and Activity code: it polls a Task Queue, executes Tasks, and reports the results to the
Temporal Service. In conversation, "Worker" can mean a Worker Program, a Worker Process, or a Worker Entity; Temporal
documentation distinguishes them.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Worker Entity](/workers#worker-entity)

A Worker Entity is the individual Worker within a Worker Process that listens to a specific Task Queue.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Worker Process](/workers#worker-process)

A Worker Process is responsible for polling a Task Queue, dequeueing a Task, executing your code in response to a Task,
and responding to the Temporal Server with the results.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Worker Program](/workers#worker-program)

A Worker Program is the static code that defines the constraints of the Worker Process, developed using the APIs of a
Temporal SDK.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Worker Service](/temporal-service/temporal-server#worker-service)

The Worker Service runs background processing for the replication queue, system Workflows, and (in versions older than
1.5.0) the Kafka visibility processor.

<!-- _Tags: [term](/tags/term)_ -->

#### [Worker Session](/task-routing#worker-session)

A Worker Session is a feature of some SDKs that runs a set of Activity Tasks on the same Worker without requiring you to
specify Task Queue names.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Worker Versioning](/worker-versioning)

Worker Versioning is a Temporal feature for deploying new Workflow code without breaking Workflow Executions that are
already running. It groups Workers into Worker Deployments and Worker Deployment Versions. You can give each Workflow
Type a Versioning Behavior: a Pinned Workflow Execution completes on the version it started on, and an Auto-Upgrade
Workflow Execution moves to the new version when you make it current.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow](/workflows)

A Workflow is a durable function: its Workflow Definition orchestrates Activities, Timers, and messages, and each
Workflow Execution keeps its state across failures until it completes. In conversation, "Workflow" can mean a Workflow
Type, a Workflow Definition, or a Workflow Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow cache](/workflow-execution#workflow-cache)

The Workflow cache is an in-memory cache on a Worker that holds the state of Workflow Executions it has processed, so
later Workflow Tasks can avoid a full Event History replay. It's used with [Sticky Execution](/sticky-execution). See
also [Workflow Cache Tuning](/develop/worker-performance/workflow-cache).

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow Activity](/workflow-activity)

A Workflow Activity is an Activity Execution orchestrated by a Workflow. Its results are persisted to the Workflow and
Events are added to the Workflow Execution's Event History. Contrast with
[Standalone Activity](/standalone-activity) and [Local Activity](/local-activity).

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow Definition](/workflow-definition)

A Workflow Definition is the code that defines the constraints of a Workflow Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow Execution](/workflow-execution)

A Temporal Workflow Execution is a durable, scalable, reliable, and reactive function execution. It is the main unit of
execution of a Temporal Application.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow Execution Timeout](/encyclopedia/detecting-workflow-failures#workflow-execution-timeout)

A Workflow Execution Timeout is the maximum time that a Workflow Execution can be executing (have an Open status)
including retries and any usage of Continue As New.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [timeouts](/tags/timeouts)_ -->

#### [Workflow History Export](/cloud/export)

Workflow History Export is a Temporal Cloud feature that exports Closed Workflow Histories to your Cloud Storage Sink.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [temporal-cloud](/tags/temporal-cloud), [operations](/tags/operations)_ -->

#### [Workflow ID](/workflow-execution/workflowid-runid#workflow-id)

A Workflow ID is a customizable, application-level identifier for a Workflow Execution that is unique to an Open
Workflow Execution within a Namespace.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow ID Conflict Policy](/workflow-execution/workflowid-runid#workflow-id-conflict-policy)

A Workflow ID Conflict Policy determines how to resolve the conflict when spawning a new Workflow Execution with a
particular Workflow ID that is used by an Open Workflow Execution already.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow ID Reuse Policy](/workflow-execution/workflowid-runid#workflow-id-reuse-policy)

A Workflow ID Reuse Policy determines whether a Workflow Execution is allowed to spawn with a particular Workflow ID, if
that Workflow ID has been used with a previous, and now Closed, Workflow Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow orchestration](/durable-execution)

Workflow orchestration coordinates the steps of a multi-step process, such as service calls, retries, and waits, so the
process runs to completion. In Temporal, a Workflow Definition coordinates the steps, and Durable Execution keeps the
Workflow Execution's state and progress across failures.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow Run Timeout](/encyclopedia/detecting-workflow-failures#workflow-run-timeout)

A Workflow Run Timeout is the maximum duration of a single Workflow Run. It doesn't include retries or Continue-As-New.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [timeouts](/tags/timeouts)_ -->

#### [Workflow Task](/tasks#workflow-task)

A Workflow Task is a Task that contains the context needed to make progress with a Workflow Execution.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow Task Execution](/tasks#workflow-task-execution)

A Workflow Task Execution is a Worker's processing of a Workflow Task to make progress on the execution of a Workflow
Definition.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

#### [Workflow Task Timeout](/encyclopedia/detecting-workflow-failures#workflow-task-timeout)

A Workflow Task Timeout is the maximum amount of time that the Temporal Server will wait for a Worker to start
processing a Workflow Task after the Task has been pulled from the Task Queue.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation), [timeouts](/tags/timeouts)_ -->

#### [Workflow Type](/workflow-definition#workflow-type)

A Workflow Type is a name that maps to a Workflow Definition.

<!-- _Tags: [term](/tags/term), [explanation](/tags/explanation)_ -->

## Deprecated terms

#### `tctl` (_deprecated_)

tctl is a command-line tool that you can use to interact with a Temporal Service. It is superseded by the
[Temporal CLI utility](#cli).
