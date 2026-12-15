---
id: external-storage
title: External Storage
description:
  External Storage offloads large payloads to an external store like S3, keeping only a small reference in the event
  history.
slug: /external-storage
toc_max_heading_level: 4
tags:
  - Concepts
  - Data Converters
---

import { CaptionedImage, ReleaseNoteHeader } from '@site/src/components';

<ReleaseNoteHeader featureName="externalStorage">
  APIs and configuration may change before General Availability. Join the
  [#large-payloads Slack channel](https://temporalio.slack.com/archives/C09VA2DE15Y) to provide feedback or ask for
  help.
</ReleaseNoteHeader>

External Storage offloads payloads to an external store (such as Amazon S3) and passes a small reference token through
the Event History instead. This is called the
[claim check pattern](https://dataengineering.wiki/Concepts/Software+Engineering/Claim+Check+Pattern).

For SDK-specific usage guides, see:

- [.NET SDK: Large payload storage](/develop/dotnet/best-practices/data-handling/external-storage)
- [Go SDK: Large payload storage](/develop/go/data-handling/external-storage)
- [Java SDK: Large payload storage](/develop/java/data-handling/external-storage)
- [Python SDK: Large payload storage](/develop/python/data-handling/external-storage)
- [Ruby SDK: Large payload storage](/develop/ruby/best-practices/data-handling/external-storage)
- [Rust SDK: Large payload storage](/develop/rust/best-practices/data-handling/external-storage)
- [TypeScript SDK: Large payload storage](/develop/typescript/best-practices/data-handling/external-storage)

## Why use External Storage

The Temporal Service enforces a maximum per-payload size. The default and recommended limit is 2 MB. Self-hosted users
can [configure this limit](/self-hosted-guide/defaults), but it is fixed at 2 MB on Temporal Cloud. Payloads that exceed
this limit fail the operation. Without External Storage, you must restructure your code to work around the limit, for
example by splitting data across multiple Workflows.

Even when individual payloads stay under the hard limit, payload data accumulates in Event History. Every Activity input
and output is persisted, so Workflows that pass data through many Activities can see history size grow quickly. Large
histories degrade Workflow Task latency. You may use [Continue-as-New](/workflow-execution/continue-as-new) to work
around this problem, but that comes with other tradeoffs.

External Storage addresses several common scenarios:

- **Data processing pipelines.** Workflows that process documents, images, or other large blobs can exceed the
  per-payload limit.
- **AI agent conversations.** Long conversation histories grow with each turn, and the cumulative size can degrade
  Workflow performance.
- **Spiky data sizes.** Some Workflows handle data that is usually small but occasionally large. The Claim check pattern
  handles these spikes transparently, offloading only the payloads that reach the size threshold.
- **Migration to Temporal Cloud.** Self-hosted deployments may have higher configured payload limits. External Storage
  lets you migrate to Cloud without restructuring Workflows that exceed the 2 MB limit.
- **Data governance.** While Temporal supports end-to-end client-side encryption, some organizations prefer to store
  payload data in infrastructure they control. Lower the offload size threshold to externalize all payloads regardless
  of size. The setting varies by SDK; see the SDK-specific usage guides below.

For SDK-specific usage guides, see:

- [.NET SDK: Large payload storage](/develop/dotnet/best-practices/data-handling/external-storage)
- [Go SDK: Large payload storage](/develop/go/data-handling/external-storage)
- [Java SDK: Large payload storage](/develop/java/data-handling/external-storage)
- [Python SDK: Large payload storage](/develop/python/data-handling/external-storage)
- [Ruby SDK: Large payload storage](/develop/ruby/best-practices/data-handling/external-storage)
- [Rust SDK: Large payload storage](/develop/rust/best-practices/data-handling/external-storage)
- [TypeScript SDK: Large payload storage](/develop/typescript/best-practices/data-handling/external-storage)

## How External Storage fits in the data conversion pipeline {/* #data-pipeline */}

During [Data Conversion](/dataconversion), External Storage sits at the end of the pipeline, after both the
[Payload Converter](/payload-converter) and the [Payload Codec](/payload-codec):

<CaptionedImage
  src="/diagrams/data-converter-flow-with-external-storage.svg"
  srcDark="/diagrams/data-converter-flow-dark.svg"
  title="The Flow of Data through a Data Converter"
  alt="The Flow of Data through a Data Converter"
/>

When a Temporal Client sends a payload that reaches or exceeds the configured size threshold, the storage driver uploads
the payload to your external store and replaces it with a lightweight reference. Payloads below the threshold stay
inline in the Event History.

When the Temporal Service dispatches Tasks to the Worker, the process reverses. The Worker downloads the referenced
payloads from external storage in parallel, then passes them back through the Payload Codec and Payload Converter to
reconstruct the original data.

The SDK parallelizes uploads and downloads to minimize latency. When a single Workflow Task involves multiple payloads
that reach the threshold, the SDK uploads or downloads all of them concurrently rather than one at a time. This allows
external storage operations to scale well even when a Task carries many large payloads.

When a payload is offloaded to external storage, the Temporal UI displays a reference token instead of the actual data.
This is expected. Your application code receives the fully decoded result because the SDK transparently retrieves the
payload from external storage before returning it to your Workflow or Client.

Because External Storage runs after the Payload Codec, if you use an encryption codec, payloads are already encrypted
before upload to your store.

## Choose a storage system {/* #choose-storage */}

A production storage system should meet the following requirements:

- Store payload data durably and retain it for the full Workflow lifetime plus the Namespace retention period. See
  [Lifecycle management](#lifecycle) for details.
- Be reachable from every Client, Worker, and Codec Server that encodes or decodes payloads.
- Support your expected payload sizes.
- Return consistent data immediately after a write completes.
- Meet your latency and throughput requirements under realistic load.
- Provide appropriate controls for authentication, encryption, monitoring, and backup.

Start with an object store such as Amazon S3, Google Cloud Storage, or Azure Blob Storage unless you have a specific
reason to use a different system, such as lower latency or existing infrastructure constraints.

- **Amazon S3, Google Cloud Storage, Azure Blob Storage:** Default choice for durable payload storage. We provide a
  first-party S3 storage driver for the [.NET](/develop/dotnet/best-practices/data-handling/external-storage#store-and-retrieve-large-payloads-with-amazon-s3), [Go](/develop/go/data-handling/external-storage#store-and-retrieve-large-payloads), [Java](/develop/java/data-handling/external-storage#store-and-retrieve-large-payloads-with-amazon-s3), [Python](/develop/python/data-handling/external-storage#store-and-retrieve-large-payloads-with-amazon-s3), [Ruby](/develop/ruby/best-practices/data-handling/external-storage#store-and-retrieve-large-payloads-with-amazon-s3), [Rust](/develop/rust/best-practices/data-handling/external-storage#store-and-retrieve-large-payloads-with-amazon-s3), and [TypeScript](/develop/typescript/best-practices/data-handling/external-storage#store-and-retrieve-large-payloads) SDKs,
  and a first-party Google Cloud Storage driver for the [Go](/develop/go/data-handling/external-storage#store-and-retrieve-large-payloads) and [TypeScript](/develop/typescript/best-practices/data-handling/external-storage#store-and-retrieve-large-payloads) SDKs.
- **Google Cloud Bigtable:** Low-latency reads on Google Cloud, but payloads must fit within Bigtable's cell and row size limits.
- **Redis:** Suitable when configured for durability (such as with AOF persistence), not as an evicting cache. Refer to the [Python Redis storage driver sample](https://github.com/temporalio/samples-python/tree/main/external_storage_redis) for an example implementation. 

## Storage drivers

A storage driver connects External Storage to a backing store. Each driver provides two operations:

- **Store**. Upload payloads and return a claim, which is a set of key-value pairs the driver uses to locate the payload
  later.
- **Retrieve**. Download payloads using the claims that `store` produced.

The S3 driver also includes diagnostic metadata in error messages, such as the AWS region, to help with troubleshooting
storage failures.

Temporal SDKs include built-in drivers for common storage systems like Amazon S3. You can configure multiple storage
drivers and use a selector function to route payloads to different drivers based on size, type, or other criteria such
as hot and cold storage tiers.

### Custom storage drivers

If the built-in drivers don't support your storage backend, you can implement a custom driver. For SDK-specific
examples, see:

- [.NET SDK: Implement a custom storage driver](/develop/dotnet/best-practices/data-handling/external-storage#implement-a-custom-storage-driver)
- [Go SDK: Implement a custom storage driver](/develop/go/data-handling/external-storage#implement-a-custom-storage-driver)
- [Java SDK: Implement a custom storage driver](/develop/java/data-handling/external-storage#implement-a-custom-storage-driver)
- [Python SDK: Implement a custom storage driver](/develop/python/data-handling/external-storage#implement-a-custom-storage-driver)
- [Ruby SDK: Implement a custom storage driver](/develop/ruby/best-practices/data-handling/external-storage#implement-a-custom-storage-driver)
- [Rust SDK: Implement a custom storage driver](/develop/rust/best-practices/data-handling/external-storage#implement-a-custom-storage-driver)
- [TypeScript SDK: Implement a custom storage driver](/develop/typescript/best-practices/data-handling/external-storage#implement-a-custom-storage-driver)

For example, see the
[Redis storage driver sample](https://github.com/temporalio/samples-python/tree/main/external_storage_redis).

## Key configuration settings

Configure External Storage on the Data Converter. The key settings are:

- **Size threshold**. The driver offloads payloads whose serialized size reaches or exceeds this value. Defaults to
  256 KiB.
- **Drivers**. One or more storage driver implementations.
- **Driver selector**. When using multiple drivers, you must provide a function that chooses which driver handles each
  payload.

## Lifecycle management for external storage {/* #lifecycle */}

Temporal does not automatically delete payloads from your external store. Payloads can also be orphaned if a request
fails after the upload completes. We recommend you configure a lifecycle policy that both ensures these payloads are
eventually cleaned up and provides a grace period for debugging and recovery.

Your TTL must be long enough that payloads remain available for the entire lifetime of the Workflow plus its retention
window:

```
TTL > Maximum Workflow Run Timeout + Namespace Retention Period
```

For example, if your longest-running Workflow has a Run Timeout of 14 days and your Namespace retention period is 30
days, configure your lifecycle rule to expire objects after at least 44 days.

If your Workflows run indefinitely (no Run Timeout), there is no finite TTL that guarantees safety. Set a generous TTL
based on your operational needs. Use [Continue-as-New](/workflow-execution/continue-as-new) for Workflows that need to
run longer. The new run uploads fresh payloads, and the old run's payloads only need to survive through its retention
period.

## Durable External Storage {/* #durable-external-storage */}

External Storage stores payloads in a single storage backend. If that backend becomes unavailable, Workers can't
retrieve payloads. To protect against regional or provider failures, implement your drivers in a way that takes
advantage of your storage provider's redundancy features, such as cross-region replication and multi-region routing.

:::info Storage failures are not retried within a Task attempt

The SDK does not retry a failed `Store` or `Retrieve` call within the same Task attempt. If your storage driver
returns an error, that failure fails the current Workflow Task or Activity Task attempt. Temporal retries the Task as
a whole, and the new attempt retries the storage operation along with the rest of the Task. For Activities, the
[Retry Policy](/encyclopedia/retry-policies) controls the timing of that retry.

To alert on these failures and triage them, see
[External Storage failures](/troubleshooting/execution-failures#external-storage-failures).

:::

### S3 Multi-Region Access Points

The built-in S3 storage driver supports
[S3 Multi-Region Access Points (MRAP)](https://aws.amazon.com/s3/features/multi-region-access-points/) as the bucket
endpoint. Combined with
[Cross-Region Replication (CRR)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication.html), this gives you
automatic failover across regions: if a bucket or region becomes unavailable, requests route to the closest healthy
bucket.

For setup instructions, see
[Configuring S3 Multi-Region Access Points with replication](https://docs.aws.amazon.com/AmazonS3/latest/userguide/MultiRegionAccessPointBucketReplication.html)
in the AWS documentation. After creating the MRAP, configure the External Storage S3 driver to use the MRAP ARN in place
of the bucket name.

### Replication tradeoffs

Cross-region replication introduces eventual consistency. After a write, a read in another region may temporarily miss
the object. To mitigate:

- Ensure Activities that read from External Storage have appropriate retry policies, so they recover from transient
  unavailability caused by replication lag.
- If an Activity needs to read a payload immediately after it is written, prefer scheduling it on the same Worker or in
  the same region to avoid the lag window.

By default, S3 CRR has no SLA on replication time. If you need stronger guarantees, enable
[Replication Time Control](https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication-time-control.html).

Replication and versioning can also significantly increase storage costs. Check your provider's pricing before enabling.
