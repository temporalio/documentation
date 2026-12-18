---
id: index
title: Troubleshoot Serverless Workers
sidebar_label: Serverless Workers
description:
  Diagnose issues with Temporal Serverless Workers by tracing the flow from Task Queue to Worker execution on your
  compute provider.
slug: /troubleshooting/serverless-workers
toc_max_heading_level: 4
tags:
  - Workers
  - Serverless
  - Troubleshooting
---

import { ReleaseNoteHeader } from '@site/src/components';

<ReleaseNoteHeader type="publicPreview">
  AWS Lambda and GCP Cloud Run support are in Public Preview.
</ReleaseNoteHeader>

When a Serverless Worker is not running your Tasks, the failure is almost always in one of three places: the
[Worker Controller Instance (WCI)](/serverless-workers#how-invocation-works) is not starting compute, the compute
provider is rejecting the request, or the Worker starts but cannot do its job.

Every provider follows the same overall shape:

1. You deploy the Worker to the compute provider.
2. You create a [Worker Deployment Version](/worker-versioning#deployment-versions) with a compute configuration. This
   starts a WCI Workflow.
3. A Worker polls the Temporal Service, which binds its [Task Queue](/task-queue) to the Worker Deployment Version.
4. The WCI monitors that Task Queue. The [Matching Service](/temporal-service/temporal-server#matching-service) also
   signals the WCI when a Task arrives with no Worker free to take it.
5. Work arrives, the WCI starts compute, and the Worker processes Tasks.

For regional compute configurations, also check the version's
[scaling groups](/serverless-workers#scaling-groups). A group must match the Namespace's active region, or an unscoped
default must apply. A running WCI does not by itself show that compute is configured for the active region.

The WCI invokes a Lambda or Modal function or an Amazon Bedrock AgentCore Runtime endpoint. On GCP Cloud Run, it
resizes a long-lived Worker Pool.
Use the guide for your compute provider.

- [**AWS**](/troubleshooting/serverless-workers/aws) - Diagnose Lambda invocation failures and timeouts, AgentCore
  Runtime connection issues, and IAM role errors on either provider.
- [**GCP Cloud Run**](/troubleshooting/serverless-workers/cloud-run) - Diagnose Worker Pools that never scale up,
  impersonation and IAM failures, and instances stopped mid-Activity.
- [**Modal** (Pre-release)](/troubleshooting/serverless-workers/modal) - Check function invocations, workspace access, and Worker logs.
