---
id: principal-attribution
title: Principal Attribution
sidebar_label: Principal Attribution
description: The authenticated Principal behind each Workflow Event and Standalone Activity Execution, and how to turn attribution on for a Namespace.
slug: /principal-attribution
toc_max_heading_level: 4
tags:
  - Concepts
  - Security
  - Workflows
  - Activities
---

import { ReleaseNoteHeader } from '@site/src/components';

<ReleaseNoteHeader type="publicPreview">
Email addresses can be displayed, which may be considered Personally Identifiable Information (PII), and should be handled according to your organization's privacy, access control, logging, and retention policies.

On Temporal Cloud, Workflow attribution is off by default and Standalone Activity attribution is on by default. To change either setting for a Namespace, contact [Temporal Cloud support](/evaluate/cloud/support#support-ticket).
</ReleaseNoteHeader>

For your Workflows and Standalone Activities, Principal Attribution answers the audit question "Who did this, and how were they authenticated?"
Temporal records the authenticated Principal (the user or service) behind each action. You can see who started a Workflow, sent a Signal, or requested cancellation, and who started, handled, and closed a [Standalone Activity](/standalone-activity). You can also see which authentication method they used.

The Temporal Service sets the Principal from the authenticated caller, so Client code can't set or change it. This differs from the `identity` field, which SDK clients and Workers set themselves and which isn't suitable for an audit record. See [Worker Identity](/workers#worker-identity).

With Principal Attribution you can:

- **Meet audit and compliance requirements.** Show a reviewer exactly which user or service performed each action.
- **Investigate incidents faster.** Trace an unexpected start, Signal, cancellation, or termination back to the caller or Worker that made it.
- **Support access governance and accountability.** See who is acting on your Workflows and Activities, based on credentials Temporal has verified.

## What you can see {/* #what-you-can-see */}

| Execution type | What is attributed | Where to see it |
| -------------- | ------------------ | --------------- |
| Workflow | The caller of each API request that creates an Event, such as a Workflow start, a Signal, or a cancellation request. When a Worker completes a Workflow Task or an Activity, the Event carries that Worker's Principal. | [Event History](/workflow-execution/event#event-history) |
| Standalone Activity | Who started the Activity Execution, which Worker most recently handled it, and who closed it. | The Web UI **Principals** section, or `DescribeActivityExecution`. See [Standalone Activities](#standalone-activities). |

Workflow attribution is off by default, and Standalone Activity attribution is on by default. To change either, see
[Temporal Cloud](#temporal-cloud) or [Self-hosted Temporal](#self-hosted).

A call that creates no record, such as a Query, isn't attributed.

## Principal Attribution is an audit record {/* #audit-record */}

Principal Attribution tells you who made a call. It doesn't authorize work that runs later.
The Temporal Service authorizes each API call with the credentials of the caller that made it.
When a Worker runs an Activity, the Temporal Service doesn't re-check the permissions of the user who started the Workflow or Standalone Activity.
If a side effect requires that user to still be authorized, check their current permissions in your application, for example in the Activity.
To pass that user's identity into the Activity, use [Context Propagation](/encyclopedia/context-propagation).

A Principal has a Type and a Name.
The Name is stored as it was at write time. It doesn't change if the user or service account is later renamed, and Names aren't guaranteed to be unique. Several mTLS certificates can share one Common Name.

## Standalone Activities {/* #standalone-activities */}

A Standalone Activity has no Event History, so Temporal records Principal Attribution as three fields on the Activity Execution.
Together they tell you who started the Activity, which Worker last handled it, and who closed it.

To view them, open the Standalone Activity in the Web UI, or call `DescribeActivityExecution`.

| Field | Answers | Details |
| ----- | ------- | ------- |
| `started_by_principal` | Who started this Activity? | The caller of `StartActivityExecution`. Written once. |
| `last_worker_principal` | Which Worker handled it last? | The Worker that most recently polled for the Activity Task, started it eagerly, or completed, failed, or acknowledged cancellation of it. |
| `closed_by_principal` | Who ended it? | The Principal on the request that first closes the Activity Execution. Written once. |

Each field contains the Principal's `type` and `name_at_write_time`.

**In the Web UI**, the **Principals** section shows Started by, Last Worker (with the Worker's identity), and Closed by.
The section appears only when at least one Principal has a name, and requires Temporal UI 2.58.0 or later. An older UI server doesn't display the fields.

**In the API**, `DescribeActivityExecution` returns the fields on `ActivityExecutionInfo` as `started_by_principal`, `last_worker_principal`, and `closed_by_principal`. List APIs don't return them.

Anyone who can read Event History or describe the Activity Execution can see the Principals, including email addresses.

### How each field is set {/* #standalone-activity-fields */}

**Last Worker.** `last_worker_principal` is replaced by each later Worker response.
A Worker response with no Principal clears it and still updates `last_worker_identity`.
A Heartbeat, a timeout, Terminate, Pause, Unpause, Reset, or Update Options leaves it unchanged.

**Closed by.** `closed_by_principal` is set only by the request that closes the Activity Execution:

- When a Worker completes the Activity, fails it with a non-retryable Failure or after retries are exhausted, or acknowledges a cancellation, that Worker's Principal is recorded.
- The caller of `TerminateActivityExecution` is recorded.
- When no attempt is in progress, the caller of `RequestCancelActivityExecution` is recorded.
- When a Worker already has the attempt, the cancel request leaves the Activity open. The Worker that acknowledges the cancellation is recorded. The user who requested cancellation is not.

A retryable Failure leaves the Activity open and updates `last_worker_principal` only.
When a timeout closes the Activity Execution, there is no caller, so `closed_by_principal` isn't set.
Pause, Unpause, Reset, and Update Options aren't stored on any Principal field.

## Temporal Cloud {/* #temporal-cloud */}

When Principal Attribution is enabled, Temporal Cloud sets the Principal Type and Principal Name:

| Type | Name |
| ---- | ---- |
| `users` | user email address |
| `service-accounts` | service account name |
| `mtls` | Common Name (CN), or the Subject Distinguished Name (DN) when the CN is not present |
| `temporal` | Temporal internal services |

| Execution type | Default on Temporal Cloud |
| -------------- | ------------------------- |
| Workflow | Off. Contact Temporal Cloud support to enable it for a Namespace. |
| Standalone Activity | On. Contact Temporal Cloud support to turn it off. |

To change either setting for a Namespace, contact [Temporal Cloud support](/evaluate/cloud/support#support-ticket).
The flags and their effects are in the [self-hosted table](#self-hosted).

Recording a Principal increases the size of each attributed Event and adds data to Standalone Activity Execution state.

After you turn off Standalone Activity attribution, `started_by_principal` and `closed_by_principal` stay.
The next Worker poll, completion, Failure, or cancellation acknowledgement clears `last_worker_principal`.

## Self-hosted Temporal {/* #self-hosted */}

Self-hosted Temporal uses Namespace-scoped dynamic config flags:

| Dynamic config | Effect | Default |
| -------------- | ------ | ------- |
| `frontend.enablePrincipalHeader` | Required for Workflow and Standalone Activity attribution. Setting it to `false` stops new Principals for both. | `true` |
| `frontend.enablePrincipalPropagation` | Writes the Principal onto Workflow Event History. Requires OSS Server v1.31.0 or later. It has no effect on Standalone Activities. | `false` |
| `frontend.enableStandaloneActivityPrincipalPropagation` | Writes the Principal onto Standalone Activity Execution state. Requires OSS Server v1.34.0 or later. It has no effect on Workflow Event History. | `true` |

To enable Workflow attribution for one Namespace:

```yaml
frontend.enablePrincipalPropagation:
  - value: true
    constraints:
      namespace: "my-namespace"
```

To disable Standalone Activity attribution for one Namespace without changing Workflow attribution:

```yaml
frontend.enableStandaloneActivityPrincipalPropagation:
  - value: false
    constraints:
      namespace: "my-namespace"
```

With the default Authorizer and the default JWT ClaimMapper, the Principal is:

| Type | Name |
| ---- | ---- |
| `jwt` | value of the JWT `sub` claim |
| `temporal` | `internal` (for internal frontend requests) |

A custom Authorizer must set the `Principal` field on `authorization.Result`.
A custom ClaimMapper controls the `AuthType` and `Subject` values that the default Authorizer copies into the Principal.
If a request has no Principal, nothing is recorded for that request.
