---
id: global-namespaces
title: Global Namespace
description: This guide covers everything about Global Namespaces within the Temporal Platform.
slug: /global-namespace
toc_max_heading_level: 4
tags:
  - Concepts
  - Namespaces
---

This page provides an overview of Global Namespace.

## What is a Global Namespace? {/* #global-namespace */}

A Global Namespace is a [Namespace](/namespaces) that exists across Clusters when [Multi-Cluster Replication](/temporal-service/multi-cluster-replication) is set up.

- [How to register a Global Namespace](/cli/command-reference/operator#create)
- [How to fail over a Global Namespace](/self-hosted-guide/multi-cluster-replication#how-to-fail-over-a-global-namespace)

The Global Namespace feature enables Workflow Executions to progress through another Cluster in the event of a failover.

A Global Namespace may be replicated to any number of Clusters, but only one Cluster is active at a time during normal operation.
During a failover, the source and destination Clusters can briefly disagree about which one is active until the failover replicates; see [How to fail over a Global Namespace](/self-hosted-guide/multi-cluster-replication#how-to-fail-over-a-global-namespace) for planned and forced failover procedures.

For a failover to be successful, Worker Processes must be polling for Tasks for the Global Namespace on all Clusters.

A Global Namespace has a failover version.
Because a failover can be triggered from any Cluster, the failover version prevents certain conflicts from occurring if a failover is mistakenly triggered simultaneously on two Clusters.

Only the active Cluster dispatches [Tasks](/tasks#task); however, certain conflicts are possible.
A Namespace that isn't replicated can provide at-most-once semantics for an Activity Execution when the Activity's Retry Policy sets [Maximum Attempts](/encyclopedia/retry-policies#maximum-attempts) to 1.
Global Namespaces support only at-least-once semantics, because a failover can dispatch an Activity again after it completed (see [Prevent duplicate Activity effects](/self-hosted-guide/multi-cluster-replication#prevent-duplicate-activity-effects)).
Worker Processes on the standby Clusters are idle until a failover occurs and their Cluster becomes active.

Temporal Application API calls made to a non-active Cluster are rejected with a **NamespaceNotActiveError** which contains the name of the current active Cluster.
It is the responsibility of the Temporal Application to call the Cluster that is currently active.
