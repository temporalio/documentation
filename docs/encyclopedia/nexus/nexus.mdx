---
id: nexus
title: Temporal Nexus
description: Nexus lets teams call each other's Temporal Applications by Endpoint name, with durable calls across Namespaces and clouds and no exposed internals.
toc_max_heading_level: 4
slug: /nexus
tags:
  - Nexus
  - Concepts
---

import { CaptionedImage } from '@site/src/components';

In a company with multiple engineering teams, no single team owns everything. One team might focus on ordering, another builds the payment app, and another manages inventory.

But these applications still need to work together. Your team might build an order app that needs to charge a customer using the payment app another team owns. You don't need to know how payments work behind the scenes; you just need a way to use that functionality.

Nexus gives Temporal Applications a standard way to use functionality in other applications, while each team stays in control of its own code and logic.

## Nexus as durable microservices

With Nexus, each team owns a service with a clear contract, runs it in its own Namespace, and lets other teams call it by name. A misbehaving Worker affects only its own team's Namespace, and other teams get access to one Endpoint instead of the whole Namespace.

With an ordinary network call between microservices, the caller has to make the call reliable on its own. A Nexus call is durable instead: if the other team's service is down, the request waits and runs when the service is back, as long as that happens before the call's [timeout](/nexus/operations#schedule-to-close-timeout).

## How does Nexus fit into an existing Temporal application?

Building blocks such as Activities, Workflows, Signals and Queries are execution-level primitives. They do their work inside one team's system. Nexus is a platform-level primitive: it shares durable operations across teams and Namespaces without exposing Workflow IDs, Task Queues or other internals.

## Why use Temporal Nexus?

Nexus saves you from building and maintaining a separate connection for every pair of teams.

Let's say Payments, Fraud, and Shipping need to talk to each other constantly. Teams often connect them in different ways: custom gateways, HTTP clients, and webhooks, or Child Workflows and Activity wrappers with Temporal.

Each approach has gaps. Child Workflows can't cross a Namespace boundary, for example, and custom gateways aren't durable by default. See [Nexus, Child Workflows, or Activities?](/evaluate/features/nexus#nexus-child-workflows-or-activities) for the full comparison.

These connections also depend on details the other team owns, such as its URL, Namespace, or Task Queue, and break when that team changes them.

Nexus gives separate teams one shared way to connect, and each team shares only the specific things other teams can call.

<CaptionedImage
    src="/diagrams/nexus-share-only-what-you-choose.svg"
    srcDark="/diagrams/nexus-share-only-what-you-choose-dark.svg"
    title="Share only what you choose: other teams get access to one thing, not everything"
    alt="Another team reaches only the Charge a customer Operation through Nexus. The payments team's customer records and internal systems stay private."
/>

## How many different ways can you connect with Nexus?

Every boundary between systems is a place where things can break. Nexus works across these:

- **Cross-Namespace:** Each team gets their own isolated environment with their own code, security, and infrastructure. Nexus connects them without either team having to expose their internals to the other.
- **Cross-Team:** Teams agree only on the Service contract, so each can change its implementation and release on its own schedule.
- **Cross-SDK:** The caller and handler can use different languages. Nexus is available in the [Go](/develop/go/nexus), [Java](/develop/java/nexus), [Python](/develop/python/nexus), [TypeScript](/develop/typescript/nexus), [.NET](/develop/dotnet/nexus), and [Rust](/develop/rust/nexus) ([Pre-release](/evaluate/product-release-stages#pre-release)) SDKs.
- **Cross-Region (Temporal Cloud):** A team running infrastructure in one geographic region can call a team running in a different region over a secure, encrypted connection.
- **Cross-Cloud (Temporal Cloud):** A team on AWS can call a team on GCP.
- **Cross-Project (Temporal Cloud):** Namespaces are grouped into Projects. A caller Namespace in one Project can invoke a Nexus Endpoint owned by another Project, as long as it's on the Endpoint's allowlist.

The same reliability holds across all of them.

<CaptionedImage
    src="/diagrams/nexus-connection-boundaries.svg"
    srcDark="/diagrams/nexus-connection-boundaries-dark.svg"
    alt="Nexus connects a caller and a handler across Namespaces, teams, SDKs, regions, clouds, and Projects. Cross-Region, Cross-Cloud, and Cross-Project are Temporal Cloud features."
/>

## The four parts of Nexus

- **[Service](/nexus/services):** A team's list of what they offer to other teams. For example, a payments team offers a service to process payments.
- **[Operation](/nexus/operations):** A specific task or functionality another team can request. A synchronous Operation finishes within a 10-second deadline. An asynchronous Operation can run for days, up to 60 days in Temporal Cloud, for example while a bank confirms a payment.
- **[Endpoint](/nexus/endpoints):** The name you use to reach another team's Service. You don't need to know where the team hosts its system or how it is built.
- **[Registry](/nexus/registry):** The Registry is where teams find available Endpoints. For example, a checkout team can find the existing payments service instead of building a new connection from scratch.

The payments team creates a `PaymentService` that lists what it offers, such as processing a payment or issuing a refund. The checkout team finds the payments team's Endpoint, `payments-endpoint`, in the Registry, calls it by name, and requests the `processPayment` Operation.

<CaptionedImage
    src="/diagrams/nexus-caller-handler.svg"
    srcDark="/diagrams/nexus-caller-handler-dark.svg"
    alt="The checkout team, the caller, knows the contract: the Endpoint name payments-endpoint, the PaymentService Service, the processPayment Operation, and its input and output types. The Endpoint accepts calls only from Namespaces on its allowlist. The payments team, the handler, owns its Namespace, Task Queue, Workers, language, and the Workflow, Activity, or other code behind the Operation, and can change them while the contract stays the same."
/>

## Caller vs handler

In Temporal Nexus, the caller is the application or Workflow that wants to use a capability, and the handler is the code on the other team's Worker that provides that capability. The caller starts a Nexus Operation through an Endpoint with the Service defining what's available.

The caller doesn't need to know:

- Which Namespace the handler runs in.
- Which Task Queue it uses.
- What language the handler team wrote its code in.
- Whether the handler starts a Workflow or an Activity.
- How the underlying implementation works.

The handler is the implementation registered with the other team's Worker. It receives the request, decides what to do with it, and returns the result. The handler team can change its implementation, even rewrite it in another language, and callers keep working as long as the contract stays the same.

The caller knows the contract. The handler owns the implementation.

Underneath, Nexus retries requests automatically and runs each Operation [at least once](/nexus/operations#execution-semantics).

:::tip NEXT STEPS

- [How Nexus works](/nexus/how-nexus-works) - Architecture, delivery guarantees, and multi-level calls.
- [Choosing a Nexus approach](/nexus/choosing-an-approach) - Compare calling a Nexus Operation from a Workflow, from a Client, or starting a Workflow directly.
- Quickstarts: [Go](/develop/go/nexus/quickstart) | [Java](/develop/java/nexus/quickstart) | [Python](/develop/python/nexus/quickstart) | [TypeScript](/develop/typescript/nexus/quickstart) | [.NET](/develop/dotnet/nexus/quickstart)
- [Nexus in Temporal Cloud](/cloud/nexus) - Global Registry, access controls, audit logging, and multi-region connectivity.
- [Nexus on a self-hosted Temporal Service](/production-deployment/self-hosted-guide/nexus) - Enable Nexus on your own deployment.

:::

To decide whether Nexus fits your use case, see [Evaluate Temporal Nexus](/evaluate/features/nexus).
