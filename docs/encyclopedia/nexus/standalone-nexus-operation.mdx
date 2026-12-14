---
id: standalone-nexus-operation
title: Standalone Nexus Operation
description: A Client can start a single Nexus Operation directly, without a caller Workflow, using the same Service and Worker setup.
slug: /standalone-nexus-operation
toc_max_heading_level: 4
tags:
  - Concepts
  - Nexus
  - Durable Execution
---

import ThemedImage from '@theme/ThemedImage';
import { ReleaseNoteHeader, SdkGuideLinks } from '@site/src/components';

<ReleaseNoteHeader
  featureName="standaloneNexusOperation"
  languages={["Go", "Java", "Python", "TypeScript", ".NET"]}
  guidePath="nexus/standalone-operations"
>
  Recommended for production use. API breaking changes are kept to a minimum before General Availability.
</ReleaseNoteHeader>

## What is a Standalone Nexus Operation? {/* #standalone-nexus-operation */}

A Standalone Nexus Operation is a top-level [Nexus Operation Execution](/nexus/operations) started
directly by a [Client](/encyclopedia/architecture/temporal-sdks#temporal-client), without using a caller
Workflow. Instead of calling a Nexus Operation from within a Workflow Definition, you execute it
directly from a Nexus Client created from the Temporal SDK Client and bound to a
[Nexus Endpoint](/nexus/endpoints) and Service.

<div style={{textAlign: 'center', margin: '2rem 0'}}>
  <a href="/diagrams/standalone-nexus-operations-vs-workflowlight.svg" target="_blank" rel="noopener noreferrer">
    <ThemedImage
      alt="Standalone Nexus Operation vs. Workflow - Standalone Nexus Operations execute a single Operation across Namespaces as a top-level primitive, while Workflows orchestrate multiple Nexus Operation steps"
      sources={{
        light: '/diagrams/standalone-nexus-operations-vs-workflowlight.svg',
        dark: '/diagrams/standalone-nexus-operations-vs-workflowdark.svg',
      }}
      style={{maxWidth: '100%', cursor: 'pointer'}}
    />
  </a>
</div>

Standalone Nexus Operations use the same Service contract, Operation handlers, and Worker setup as
Workflow-driven Operations — only the caller side differs. The same Operation can be executed as a
Standalone Nexus Operation and as a Workflow-driven Nexus Operation with no handler code changes.

If you need to orchestrate multiple Nexus Operations, call them from a [Workflow](/workflows). But if
you just need to execute a single Nexus Operation across Namespace boundaries, use a Standalone
Nexus Operation.

### Get started with your SDK

To make your first standalone Nexus call:

1. Create a caller Namespace where durable Nexus Operations will be started.
2. Import the Temporal SDK in your language of choice.
3. Execute a Nexus Operation through your caller Namespace using the Temporal SDK Client.

See the SDK guides below for details:

<SdkGuideLinks
  path="nexus/standalone-operations"
  filter={['go', 'java', 'python', 'typescript', 'dotnet']}
  title="Standalone Nexus Operations"
/>

## Use cases

### Make Nexus calls from anywhere

Standalone Nexus Operations let you make Nexus calls from anywhere using the Temporal SDK Client.
Any code that can construct a Temporal Client can durably hand off a Nexus Operation to Temporal, such as a UI backend or BFF, a non-Temporal microservice, an HTTP handler, or a script.
You still get automatic retries, built-in rate limiting and circuit breaking, and full execution visibility: the reliability of Nexus without the overhead of a caller (proxy) Workflow.
To weigh this against calling the same Operation from a Workflow, see [Choosing a Nexus approach](/nexus/choosing-an-approach).

## Key features

- Execute any Nexus Operation as a top-level primitive without the overhead of a caller Workflow
- Same Service contract, Operation handlers, and Worker setup as Workflow-driven Operations
- Supports both synchronous and asynchronous Nexus Operations
- At-least-once execution with automatic retries by the Nexus Machinery
- Get a handle to retrieve results, with the Operation token for asynchronous Operations
- List and count Standalone Nexus Operation Executions using [List Filter](/list-filter) queries
- Execute the same Operation from a Workflow or standalone with no handler code changes
- Run follow-up work on your own Workers when the Operation closes, using [completion callbacks](/nexus/standalone-operation-callbacks) (Pre-release)

## Migrate a single-Operation caller Workflow to a Standalone Nexus Operation {/* #migrate-from-caller-workflow */}

A common pattern is a caller Workflow whose only purpose is to invoke a single Nexus Operation.
When that's all the Workflow does, you can drop the caller Workflow entirely and call the
Operation as a Standalone Nexus Operation. The handler Namespace's Service contract, Operation
handlers, and Workers do not change — only the caller side does.

Considerations when migrating:

- If the caller Workflow does more than one Operation call, or has business logic between calls,
  keep the Workflow. Standalone Nexus Operations are a fit when a single top-level Operation
  is all the Workflow did, or when the only other work is one step after it that a
  [completion callback](/nexus/standalone-operation-callbacks) can run.
- Pick a stable Operation ID if you previously relied on Workflow ID reuse semantics for
  deduplication.
- Update Visibility queries that filtered by caller Workflow attributes.

For SDK-specific syntax, see the per-SDK guide — for example
[Go: Standalone Nexus Operations](/develop/go/nexus/standalone-operations).

## Observability {/* #observability */}

You can use [List Filters](/list-filter) to query Standalone Nexus Operation Executions by Endpoint,
Service, Operation, status, and other attributes using the SDK.

`CountNexusOperations` returns the total number of Standalone Nexus Operation Executions matching a
filter. This is the total count of executions (running, completed, failed, etc.) — not the number of
queued tasks.

## Current limitations

Standalone Nexus Operations are at [Public Preview](/evaluate/product-release-stages#public-preview).
API breaking changes are kept to a minimum before General Availability.

The following features are not supported yet:
  - Reset
  - Batch `--query` support for cancel, terminate, and delete
  - UI list-page operator actions
  - HA / multi-region (global) Namespaces using selective API forwarding. Although Temporal Server
    v1.32.1 lists the Standalone Nexus Operation APIs for selective forwarding, Standalone Nexus
    Operations are not supported on these Namespaces.

Delete is supported by the Temporal Service and by Temporal CLI v1.10.0 and later. The SDKs don't expose it yet.

## Temporal CLI support

Standalone Nexus Operations require [Temporal CLI](/cli) v1.9.0 or higher, which includes the
`temporal nexus operation` command family as a standard command group. All commands are Experimental.

Install with Homebrew:

```bash
brew install temporal
```

Or see the [Temporal CLI install guide](/cli/setup-cli) for other platforms.

Verify the installation:

```bash
temporal --version
```

Which should output v1.9.0 or higher.

:::warning

- If you see `unknown command "nexus operation"`, upgrade to Temporal CLI v1.9.0 or higher.
- If you see `Standalone Nexus operation is disabled` when running commands against a local dev server, start the dev server with `--dynamic-config-value nexusoperation.enableStandalone=true`.
- If you don't see the Standalone Nexus Operations button in the Temporal UI, make sure the UI is running the latest release and has the `EnableStandaloneNexusOperations` feature flag enabled.

:::

The `temporal nexus operation` subcommand supports Standalone Nexus Operations with commands
including: `start`, `execute`, `result`, `list`, `count`, `describe`, `cancel`, `terminate`, and `delete` (v1.10.0 and later).
The Nexus Endpoint must already exist on the server — create it with
[`temporal operator nexus endpoint create`](/cli/command-reference/operator#create-1).

## Temporal Cloud support

Standalone Nexus Operations in Temporal Cloud are available at [Public Preview](/evaluate/product-release-stages#public-preview), with [formal support](/evaluate/cloud/support#support-ticket).
Standalone Nexus Operation Executions count toward [Active and Retained Storage](/cloud/pricing#storage) in the caller Namespace, like Workflow Executions.
