---
id: persistence
title: Persistence
description: The Temporal Persistence store is a database used by the Temporal Server to persist events generated and processed in your Temporal Service and SDK.
slug: /temporal-service/persistence
toc_max_heading_level: 4
tags:
  - Concepts
  - Temporal Service
---

import * as Components from '@site/src/components';

This page discusses the following:

- [Persistence](#persistence)
- [Dependency Versions](#dependency-versions)

## What is Persistence? {/* #persistence */}

The Temporal Persistence store is a database used by the [Temporal Server](/temporal-service/temporal-server) to persist events generated and processed in your Temporal Service and SDK.

A Temporal Service's only required dependency for basic operation is the Persistence database.
Multiple types of databases are supported.

{/* Generated from bin/diagrams/definitions/temporal-database.js. To change it, edit that file, run yarn generate:diagrams, and update the alt text below to match. */}
<Components.CaptionedImage
src="/diagrams/temporal-database.svg"
srcDark="/diagrams/temporal-database-dark.svg"
title="Persistence"
alt="A Temporal Service containing a Database with five stores: Tasks Store, Workflow Execution Mutable State, Workflow Execution Event History, Namespace Metadata, and Visibility Store. Cassandra, MySQL, and PostgreSQL are supported. SQLite is for development and testing only."
/>

The database stores the following types of data:

- Tasks: Tasks to be dispatched.
- State of Workflow Executions:
  - Execution table: A capture of the mutable state of Workflow Executions.
  - History table: An append-only log of Workflow Execution History Events.
- Namespace metadata: Metadata of each Namespace in the Temporal Service.
- [Visibility](/temporal-service/visibility) data: Enables operations like "show all running Workflow Executions".
  For high-volume production environments, we recommend Elasticsearch or OpenSearch as your Visibility store.
  A small deployment can keep Visibility in the same PostgreSQL or MySQL server as its other data. See
  [Run a small self-hosted Temporal Service](/self-hosted-guide/small-deployment).

To see which of these writes drive database load on a self-hosted Temporal Service, see
[What drives database load](/self-hosted-guide/production-checklist#database-load).

An Elasticsearch database must be configured in a self-hosted Temporal Service to enable [advanced Visibility](/visibility#advanced-visibility) on Temporal Server versions 1.19.1 and earlier.

With Temporal Server version 1.20 and later, advanced Visibility features are available on SQL databases like MySQL (version 8.0.17 and later), PostgreSQL (version 12 and later), SQLite (v3.31.0 and later), and Elasticsearch.

### Dependency versions

Temporal tests compatibility by spanning the minimum and maximum stable major versions for each supported database.
The following versions are used in our test pipelines and actively tested before we release any version of Temporal:

- **Cassandra v3.11, v4.0, and 5.0.4 and later** (Cassandra 5 versions earlier than 5.0.4 are not supported)
- **PostgreSQL 13.18, 14.15, 15.10 and 16.6**
- **MySQL v5.7 and v8.0** (specifically 8.0.19+ due to a bug)

You can verify supported databases in the [Temporal Server release notes](https://github.com/temporalio/temporal/releases).

- Because Temporal Server primarily relies on core database functionality, we do not expect compatibility to break often.
  {/* Temporal has no opinions on database upgrade paths; as long as you can upgrade your database according to each project's specifications, Temporal should work with any version within supported ranges. */}
- We do not run tests with vendors like Vitess and CockroachDB.
- Temporal also supports SQLite v3.x persistence, but this is meant only for development and testing, not production usage.
