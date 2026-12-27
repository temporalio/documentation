---
id: how-nexus-works
title: How Nexus works
sidebar_label: How Nexus works
description: Nexus Services, Operations, Endpoints, and the Registry route each request to a handler Worker, with retries, circuit breaking, and at-least-once delivery.
toc_max_heading_level: 4
slug: /nexus/how-nexus-works
tags:
  - Nexus
  - Concepts
---

import { CaptionedImage, SdkGuideLinks } from '@site/src/components';

This page covers the architecture behind [Temporal Nexus](/nexus): how a request travels from a caller to a handler Worker, and what Temporal does to deliver it reliably.

Nexus connects Temporal Applications across (and within) isolated Namespaces.
Nexus is peer-to-peer, not hierarchical.
Caller and handler Workflows are siblings that communicate across Namespace boundaries.

<CaptionedImage
    src="/img/cloud/nexus/nexus-overview-short.png"
    title="Nexus connects caller and handler Namespaces through a Nexus Endpoint"
    width="100%"
    zoom="true"
/>

## Services and Operations

A [Nexus Service](/nexus/services) is a named collection of [Nexus Operations](/nexus/operations) that a team exposes.
Operations abstract the underlying implementation - callers don't need to know whether an Operation starts a Workflow, sends a Signal, runs a Query, or executes other reliable code.
If you need to orchestrate multiple Nexus Operations, call them from a Workflow. But if you just need to execute a single Nexus Operation across Namespace boundaries, use a [Standalone Nexus Operation](/standalone-nexus-operation).
For a side-by-side comparison of these options, including when to skip Nexus and start a Workflow directly, see [Choosing a Nexus approach](/nexus/choosing-an-approach).

The [Operation lifecycle](/nexus/operations#operation-lifecycle) supports two modes:

- **Asynchronous** - Starts a Workflow (on the same or a different Task Queue, with optional [Eager Start](/develop/worker-performance#eager-workflow-start)) or a [Standalone Activity](/nexus/standalone-activity), or sends an [Update](/nexus/temporal-operation-handler) to an existing Workflow. The handler returns an Operation token, and the backing Execution delivers its result when it completes. The maximum Schedule-to-Close timeout is [60 days](/evaluate/cloud/limits#nexus-operation-duration-limits).
- **Synchronous** - Completes within the [10-second handler deadline](/evaluate/cloud/limits#nexus-operation-request-timeout). Use for Signals, Queries, Updates, or other reliable low-latency calls using the [Temporal SDK Client](/nexus/operations#executing-arbitrary-code-from-a-sync-handler).

Use a Synchronous Operation only when its complete execution path is highly reliable, has predictably low latency, and finishes well within the 10-second handler deadline; otherwise, use an Asynchronous Operation.

Services and Operations are built with the Temporal SDK and typically [collocated](/nexus/patterns#collocated-pattern) in the same Worker as the Temporal primitives they abstract, or in a dedicated router Worker using the [router-queue pattern](/nexus/patterns#router-queue-pattern).

See the SDK feature guides for your language:

<SdkGuideLinks
  path="nexus/feature-guide"
  filter={['go', 'java', 'python', 'typescript', 'dotnet', 'rust']}
  title="Nexus"
/>

## Endpoints and Registry

A [Nexus Endpoint](/nexus/endpoints) is a reverse proxy that decouples callers from handlers.
Callers reference an Endpoint by name. The Endpoint routes requests to a target Namespace and Task Queue.
Callers never need to know the handler's Namespace, Task Queue, or internal implementation.

Endpoints are managed in the [Nexus Registry](/nexus/registry) using the UI, CLI, or Cloud Ops API.

In Temporal Cloud, each Endpoint also belongs to a [Project](/cloud/projects#use-nexus-across-projects).
The Project controls who can manage the Endpoint in the Cloud Ops API and UI.
It does not restrict cross-Namespace Nexus calls. Runtime access remains the Endpoint allowlist of caller Namespaces.

## Queue-based Worker architecture

Nexus uses the same queue-based Worker architecture as the rest of Temporal.
Handler Workers poll the Endpoint's target Task Queue for [Nexus Tasks](/tasks#nexus-task).
If a Nexus Service is down, caller Workflows continue to schedule Operations - they process when the service is back up, as long as that happens before the Operation's [Schedule-to-Close timeout](/nexus/operations#schedule-to-close-timeout).
No bespoke service deployments needed. Load balancing is automatic.

<CaptionedImage
    src="/img/cloud/nexus/nexus-workers-short.png"
    title="Nexus Workers poll the Endpoint's target Task Queue"
    width="100%"
    zoom="true"
/>

See [system interactions](/nexus/operations#system-interactions) for the full request flow.

## Built-in Nexus Machinery

When a caller Workflow executes a Nexus Operation, the [Nexus Machinery](/glossary#nexus-machinery) handles delivery with [at-least-once](/nexus/operations#execution-semantics) execution:

- Automatic retries with exponential backoff
- Rate limiting and concurrency limiting
- [Circuit breaking](/nexus/operations#circuit-breaking) (trips after 5 consecutive retryable errors)
- Automatic load balancing

The Machinery uses [Nexus RPC](/glossary#nexus-rpc) on the wire - a protocol supporting arbitrary-duration Operations.
You interact only with the Temporal SDK, not Nexus RPC directly.

## Multi-level calls

Nexus Operations can be composed across multiple services and teams. A handler Workflow can call another Nexus Operation, forming a chain:

- Workflow A -> Nexus Op 1 -> Workflow B -> Nexus Op 2 -> Workflow C

Each step is a separate, durable Operation with its own retries and failure handling. This enables service composition across Namespaces without requiring direct connectivity or shared configuration between teams.

## Operational reference

- [Nexus security](/nexus/security) - Access controls, secure connectivity, and payload encryption.
- [Nexus execution debugging](/nexus/execution-debugging) - Bi-directional linking, pending Operations, and tracing.
- [Nexus error handling](/nexus/error-handling) - Error types and how they surface in caller Workflows.
- [Nexus metrics](/nexus/metrics) - SDK, Cloud, and OSS cluster metrics.
