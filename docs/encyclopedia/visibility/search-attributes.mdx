---
id: search-attribute
title: Search Attributes
description: This guide on Temporal Search Attributes explains how to set up, configure, and use default and custom Search Attributes in Temporal Server versions. Learn about supported types, limits, and how to use them to enhance Workflow filtering and querying.
slug: /search-attribute
toc_max_heading_level: 4
tags:
  - Concepts
  - Visibility
  - Search Attributes
---

This page discusses the following:

- [Search Attributes](#search-attribute)
- [Default Search Attributes](#default-search-attribute)
- [Custom Search Attributes](#custom-search-attribute)

## What is a Search Attribute? {/* #search-attribute */}

A Search Attribute is an indexed field used in a [List Filter](/list-filter) to filter a list of [Workflow Executions](/workflow-execution) that have the Search Attribute in their metadata.

Each Search Attribute is a key-value pair metadata object included in a Workflow Execution's Visibility information.
This information is available in the Visibility store.

:::caution Do not use sensitive data or PII in Search Attributes

Do not include sensitive data, secrets, or personally identifiable information (PII) in Search Attribute **names or values**.
Search Attribute values are stored unencrypted in the Visibility store and are not processed by a custom [Payload Codec](/payload-codec#payload-codec).
The Temporal Server must be able to read these values in plain text to support filtering and ordering, so encryption is not possible without breaking search functionality.

Attribute names are also visible in Namespace configuration, query expressions, and Temporal UI.
Using sensitive data in either names or values risks exposure to anyone with Namespace access and may violate data protection regulations such as GDPR, HIPAA, or SOC 2.

:::

Temporal provides some [default Search Attributes](/search-attribute#default-search-attribute), such as `ExecutionStatus`, the current state of your Workflow Executions.
You can also create [custom Search Attribute](/search-attribute#custom-search-attribute) keys in your Visibility store and assign values when starting a Workflow Execution or in Workflow code.

When using [Continue-As-New](/workflow-execution/continue-as-new) or a [Temporal Cron Job](/cron-job), Search Attribute keys are carried over to the new Workflow Run by default.
Search Attribute values are only available for as long as the Workflow is.

Search Attributes are most effective for search purposes or tasks requiring collection-based result sets.
For business logic in which you need to get information about a Workflow Execution, consider one of the following:

- Storing state in a local variable and exposing it with a Query.
- Storing state in an external datastore through Activities and fetching it directly from the store.

If your business logic requires high throughput or low latency, store and fetch the data through Activities.
You might experience lag due to time passing between the Workflow's state change and the Activity updating the Visibility store.

### Default Search Attributes {/* #default-search-attribute */}

:::caution
The `BinaryChecksums` and `BuildIds` Search Attributes are deprecated. They will stop being propagated for new Workflows starting in Temporal Server 1.32 and will be fully removed from query support in Temporal Server 1.34.

Instead use:
- `TemporalWorkflowVersioningBehavior` for querying the Workflow Versioning behavior or if it is unversioned.
- `TemporalWorkerDeploymentVersion` for querying the Worker Deployment Version the Workflow is assigned to at the moment.
- `TemporalUsedWorkerDeploymentVersions` for querying the list of all Worker Deployment Versions that processed the Workflow.

:::

A Temporal Service has a set of default Search Attributes already available.
Default Search Attributes are set globally in any Namespace.
These Search Attributes are created when the initial index is created.

| NAME                                 | TYPE         | DEFINITION                                                                                                                                                                                                                                                                             |
|--------------------------------------|--------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| BatcherUser                          | Keyword      | Used by internal batcher Workflow that runs in `TemporalBatcher` Namespace division to indicate the user who started the batch operation.                                                                                                                                              |
| ~BinaryChecksums~                    | ~Keyword List~ | List of binary IDs of Workers that run the Workflow Execution. Deprecated since server version 1.21.                                                                                                                                                                                  |
| ~BuildIds~                           | ~Keyword List~ | List of Worker Build IDs that have processed the Workflow Execution, formatted as `versioned:{BuildId}` or `unversioned:{BuildId}`, or the sentinel `unversioned` value. Deprecated since server version 1.31 in favor of the `TemporalUsedWorkerDeploymentVersions` search attribute. |
| CloseTime                            | Datetime     | The time at which the Workflow Execution completed.                                                                                                                                                                                                                                    |
| ExecutionDuration                    | Int          | The time needed to run the Workflow Execution (in nanoseconds). Available only for closed Workflows.                                                                                                                                                                                   |
| ExecutionStatus                      | Keyword      | The current state of the Workflow Execution. Also set on [Standalone Activity Executions](/standalone-activity), where it holds the Activity Execution status.                                                                                                                          |
| ExecutionTime                        | Datetime     | The time at which the Execution actually begins running; same as `StartTime` for most cases but different for Cron Workflows and retried Workflows. Also set on [Standalone Activity Executions](/standalone-activity), where a [Start Delay](/standalone-activity#start-delay) pushes it past `StartTime`, making it the attribute to query for delayed jobs. |
| HistoryLength                        | Int          | The number of events in the history of Workflow Execution. Available only for closed Workflows.                                                                                                                                                                                        |
| HistorySizeBytes                     | Long         | The size of the Event History.                                                                                                                                                                                                                                                         |
| RunId                                | Keyword      | Identifies the current Workflow Execution Run.                                                                                                                                                                                                                                         |
| StartTime                            | Datetime     | The time at which the Workflow Execution started.                                                                                                                                                                                                                                      |
| StateTransitionCount                 | Int          | The number of times that Workflow Execution has persisted its state. Available only for closed Workflows.                                                                                                                                                                              |
| TaskQueue                            | Keyword      | Task Queue used by Workflow Execution.                                                                                                                                                                                                                                                 |
| TemporalChangeVersion                | Keyword List | Stores change/version pairs if the GetVersion API is enabled.                                                                                                                                                                                                                          |
| TemporalReportedProblems             | Keyword List | Stores information about Workflow task failures. Formatted as `category=<category> cause=<cause>`.                                                                                                                                                                                     |
| TemporalScheduledStartTime           | Datetime     | The time that the Workflow is schedule to start according to the Schedule Spec. Can be manually triggered. Set on Schedules.                                                                                                                                                           |
| TemporalScheduledById                | Keyword      | The ID of the Schedule that started the Workflow.                                                                                                                                                                                                                                      |
| TemporalSchedulePaused               | Boolean      | Indicates whether the Schedule has been paused. Set on Schedules.                                                                                                                                                                                                                      |
| TemporalUsedWorkerDeploymentVersions | Keyword List | The list of all Worker Deployment Versions that completed Workflow Tasks for the Workflow Execution. Each item is in the format `<deployment name>:<build id>`.                                                                                                                        |
| TemporalWorkerDeployment             | Keyword      | Indicates the name of the associated Worker Deployment.                                                                                                                                                                                                                                |
| TemporalWorkerDeploymentVersion      | Keyword      | Indicates the Version string of the associated Worker Deployment, in the format `<deployment name>:<build id>`.                                                                                                                                                                        |
| TemporalWorkflowVersioningBehavior   | Keyword      | Indicates the associated Worker Versioning behavior ("Pinned", "Auto-Upgrade", or null if not using Worker Versioning).                                                                                                                                                                |
| WorkflowId                           | Keyword      | Identifies the Workflow Execution.                                                                                                                                                                                                                                                     |
| WorkflowType                         | Keyword      | The type of Workflow.                                                                                                                                                                                                                                                                  |

- All default Search Attributes are reserved and read-only.
  You cannot create a custom one with the same name or alter the existing one.

- Search Attributes are not encrypted in the system.
  Do not use sensitive data or PII as either the Search Attribute name or value.

- To use default Search Attributes with the `Temporal` prefix in a List Filter, you can use their non-prefixed alias.
  Refer to [Search Attribute aliasing](./list-filter.mdx#search-attribute-aliasing) for details.

- On a Workflow Execution, ExecutionStatus values correspond to Workflow Execution statuses: Running, Completed, Failed, Canceled, Terminated, ContinuedAsNew, TimedOut.

- On a [Standalone Activity Execution](/standalone-activity), ExecutionStatus values correspond to Activity Execution statuses: Running, Completed, Failed, Canceled, Terminated, TimedOut, Paused.
  `Paused` is the status of an Activity that an operator has paused with [Pause](/activity-operations). Query it with `ExecutionStatus = 'Paused'`.

- StartTime, CloseTime, and ExecutionTime are stored as dates but are supported by queries that use either EpochTime in nanoseconds or a string in [RFC3339Nano format](https://pkg.go.dev/time#pkg-constants) (such as "2006-01-02T15:04:05.999999999Z07:00").
  Datetime Search Attributes also accept [relative time](/list-filter#relative-time), such as `StartTime > NOW() - '24h'`.

- ExecutionDuration is stored in nanoseconds but is supported by queries that use integers in nanoseconds, [Golang duration format](https://pkg.go.dev/time#ParseDuration), or "hh:mm:ss" format.

- CloseTime, HistoryLength, StateTransitionCount, and ExecutionDuration are present only in a closed Workflow Execution.

- ExecutionTime can differ from StartTime in retry and cron use cases.

You can use the default Search Attributes in a List Filter, such as in the Temporal Web UI or with the `temporal workflow list` commands, under the following conditions:

- Without advanced Visibility, you can only use the `=` operator with a single default Search Attribute in your List Filter.
  For example: `temporal workflow list --query "ExecutionStatus = 'Completed'"` or `temporal workflow list --query "WorkflowType = 'YourWorkflow'"`.
- With advanced Visibility, you can combine default Search Attributes in a List Filter to get a list of specific Workflow Executions.
  For example: `temporal workflow list --query "WorkflowType = 'main.YourWorkflowDefinition' and ExecutionStatus != 'Running' and (StartTime > '2022-06-07T16:46:34.236-08:00' or CloseTime < '2022-06-08T16:46:34-08:00')"`

### Custom Search Attributes {/* #custom-search-attribute */}

You can [create custom Search Attributes](/self-hosted-guide/visibility/custom-search-attributes#create-custom-search-attributes) with unique key names that are relevant to your business needs.

Use custom Search Attributes in a List Filter, such as in the Temporal Web UI or with the `temporal workflow list` commands, under the following conditions:

- Without advanced Visibility, you cannot use a custom Search Attribute in your List Filter.
- With advanced Visibility, you can create multiple custom Search Attributes and use them in combinations with List Filters to get a list of specific Workflow Executions.
  For example: `temporal workflow list --query "WorkflowType = 'main.YourWorkflowDefinition' and YourCustomSA = 'YourCustomSAValue' and (StartTime > '2022-06-07T16:46:34.236-08:00' or CloseTime < '2022-06-08T16:46:34-08:00')"`
  - With Temporal Server v1.19 and earlier, you must [integrate Elasticsearch](/self-hosted-guide/visibility/elasticsearch) to use custom Search Attributes with List Filters.
  - With Temporal Server v1.20 and later, custom Search Attribute capabilities are available on MySQL (v8.0.17 or later), PostgreSQL (v12 and later), and SQLite (v3.31.0 and later), in addition to Elasticsearch.

If you use Elasticsearch as your Visibility store, your custom Search Attributes apply globally and can be used across Namespaces.
However, if using any of the [supported SQL databases](/self-hosted-guide/visibility) with Temporal Server v1.20 and later, your custom Search Attributes are associated with a specific Namespace and can be used for Workflow Executions in that Namespace.

See [custom Search Attributes limits](/search-attribute#custom-search-attribute-limits) for limits on the number and size of custom Search Attributes you can create.

#### Supported types {/* #supported-types */}

Custom Search Attributes must be one of the following types:

- Bool
- Datetime
- Double
- Int
- Keyword
- KeywordList
- Text

Note:

- **Double** is backed up by `scaled_float` Elasticsearch type with scale factor 10000 (4 decimal digits).
- **Datetime** is backed up by `date` type with milliseconds precision in Elasticsearch 6 and `date_nanos` type with nanoseconds precision in Elasticsearch 7.
- **Int** is 64-bit integer (`long` Elasticsearch type).
- With Temporal Server v1.19 and earlier, the **Keyword** type can store a list of values.
- With Temporal Server v1.20 and later, the **Keyword** type supports only a single value.
  To store a list of values, use **KeywordList**.

:::warning List-of-values deprecation for non-list types

Storing a list of values in any single-value Search Attribute type — for example, multiple strings in a **Keyword** or **Text** attribute, or multiple integers in an **Int** attribute — is deprecated.
**KeywordList** is the only type designed to store a list of values.

New namespaces on Temporal Cloud are already blocked from using this pattern. Existing Namespaces that rely on it will need to migrate before Sep. 30, 2026. After that date, Workflow Executions with invalid Search Attribute values will fail. 
This pattern was unintended behavior inherited from the underlying Elasticsearch encoding, not a supported feature.

To migrate, choose the path that matches the type you store today:

- **Keyword:** Migrate to **KeywordList**.
- **Int:** Either migrate to **KeywordList** (store integers as strings, with string-based comparison only) or split the list into multiple individual **Int** attributes.
- **Text:** Concatenate the list values into a single space-delimited string (for example, store `["wf-1", "wf-2"]` as `"wf-1 wf-2"`).
  Because **Text** tokenizes values into words, a filter such as `SourceWorkflowIds = 'wf-1'` still matches.
  If you only need exact matching rather than word-level search, migrate to **KeywordList** instead.


:::

- The **Text** type cannot be used in the "Order By" clause.

#### Choose a string type {/* #choose-a-string-type */}

Temporal offers three string-based Search Attribute types.
The right choice depends on what you store and how you need to search for it.

- **Use `Keyword`** when you need exact matching on a single value — workflow type names, UUIDs, hyphenated IDs, dotted class names, file paths, enum values, or any structured identifier.
  `Keyword` stores the value as-is and supports `=`, `!=`, `IN`, `NOT IN`, `STARTS_WITH`, `NOT STARTS_WITH`, `BETWEEN`, and `ORDER BY`.
- **Use `KeywordList`** when you need to store and match against multiple values on a single attribute — tags, labels, or categories.
  `KeywordList` supports `=`, `!=`, `IN`, and `NOT IN`.
- **Use `Text`** only for free-form, human-readable content where you want word-level search — descriptions, notes, or error messages.
  `Text` tokenizes values into individual words and uses OR matching with the `=` operator.
  See [Text matching in List Filters](/list-filter#text) for details on how tokenization and matching work.

:::tip

Most custom Search Attributes store structured identifiers, so `Keyword` is the right default choice.
Choose `Text` only when you specifically need word-level search on prose-like content.

:::

:::note

Broader tokenizer and exact-matching improvements for `Text` Search Attributes are being evaluated as part of future Visibility enhancements.

:::

#### Custom Search Attributes limits {/* #custom-search-attribute-limits */}

{/* TODO - [How to configure maximum number of Search Attribute keys per Cluster](#) */}

The following table lists the maximum number of custom Search Attributes you can create per Namespace by supported Visibility database.

| Search Attribute type | MySQL (v8.0.17 and later) | PostgreSQL (v12 and later) | SQLite (v3.31.0 and later) | Temporal Cloud |
| --------------------- | :-----------------------: | :------------------------: | :------------------------: | :------------: |
| Bool                  |             3             |             3              |             3              |       20       |
| Datetime              |             3             |             3              |             3              |       20       |
| Double                |             3             |             3              |             3              |       20       |
| Int                   |             3             |             3              |             3              |       20       |
| Keyword               |            10             |             10             |             10             |       40       |
| KeywordList           |             3             |             3              |             3              |       5        |
| Text                  |             3             |             3              |             3              |       5        |

Temporal does not impose a limit on the number of custom Search Attributes you can create with Elasticsearch. However, [Elasticsearch sets a default mapping limit](https://www.elastic.co/guide/en/elasticsearch/reference/8.6/mapping-settings-limit.html) that may apply.
Custom Search Attributes are an advanced Visibility feature and are not supported on Cassandra.

Size limits for a custom Search Attribute:

{/*
_This refers to the SA key you create in the visibility store with `tctl search-attribute create`. this value is no longer applicable so commenting out for ref later_
Default total maximum number of Search Attribute **keys** per Temporal Service is 100. */}

- The default single Search Attribute **value** size limit is 2 KB.

{/* TODO - [How to configure Search Attribute value size limit](#) */}

- The maximum total Search Attribute size is 40 KB.

{/* TODO - [How to configure total Search Attribute size limit](#) */}

- The maximum total characters per Search Attribute value is 255.

{/* temp keeping for reference
This is configurable with [`SearchAttributesNumberOfKeysLimit`, `SearchAttributesTotalSizeLimit` and `SearchAttributesSizeOfValueLimit`](https://github.com/temporalio/temporal/blob/v1.7.0/service/history/configs/config.go#L440-L442), if you know what you are doing.
*/}

For Temporal Cloud specific configurations, see the [Defaults, limits, and configurable settings -Temporal Cloud](/evaluate/cloud/limits#number-of-custom-search-attributes) guide.

### Search Attributes on Standalone Activity Executions {/* #standalone-activity-search-attributes */}

[Standalone Activity Executions](/standalone-activity) have their own Visibility records, separate from Workflow Executions.
`ListActivities` and `CountActivities` (and `temporal activity list` and `temporal activity count`) return Standalone Activity Executions only.
Activities that run inside a Workflow are not returned by them, and they have no Visibility record of their own; find them through their Workflow Execution.

The Temporal Service sets the following Search Attributes on every Standalone Activity Execution:

| Name | Type | Definition |
|------|------|------------|
| ActivityId | Keyword | The business identifier of the Standalone Activity Execution. |
| ActivityType | Keyword | The Activity Type name. |
| ExecutionStatus | Keyword | The current state of the Standalone Activity Execution: Running, Completed, Failed, Canceled, Terminated, TimedOut, or Paused. |
| ExecutionTime | Datetime | The time at which the first Activity Task is dispatched. A [Start Delay](/standalone-activity#start-delay) pushes this past the time the Activity was started. |
| TaskQueue | Keyword | Task Queue the Standalone Activity Execution is dispatched on. |

Custom Search Attributes also apply. Set them when you start the Standalone Activity, then filter on them the same way you would for a Workflow Execution.

Search Attributes that describe Workflow structure or Event History, such as `WorkflowType`, `HistoryLength`, `HistorySizeBytes`, `ParentWorkflowId`, and `RootWorkflowId`, apply to Workflow Executions and are not set on Standalone Activity Executions.

### Usage {/* #usage */}

Search Attributes available in your Visibility store can be used with Workflow Executions for the Temporal Service.
To actually have results from the use of a [List Filter](/list-filter), Search Attributes must be added to a Workflow Execution as metadata.

- To create custom Search Attributes in your Visibility store, see [Create custom Search Attributes](/self-hosted-guide/visibility/custom-search-attributes#create-custom-search-attributes).
  On Temporal Cloud, see [Add custom Search Attributes to a Namespace in Temporal Cloud](/cloud/namespaces#custom-search-attributes).
- To remove a custom Search Attribute from the Visibility store, see [Remove custom Search Attributes](/self-hosted-guide/visibility/custom-search-attributes#remove-custom-search-attributes).
  Removing custom Search Attributes is not supported on Temporal Cloud.
- To rename a custom Search Attribute on Temporal Cloud, see [`temporal cloud namespace search-attribute rename`](/cli/command-reference/cloud/namespace#search-attribute-rename).

With Workflows you can do the following:

- Set the value of Search Attributes in your Workflow
- Update the value set for a Search Attribute from within the Workflow code
- Remove the value set for a Search Attribute from within the Workflow code

:::info Manage Search Attributes by SDK

- [How to manage Search Attributes using the Go SDK](/develop/go/platform/observability#visibility)
- [How to manage Search Attributes using the Java SDK](/develop/java/platform/observability#visibility)
- [How to manage Search Attributes using the PHP SDK](/develop/php/platform/observability#visibility)
- [How to manage Search Attributes using the Python SDK](/develop/python/platform/observability#visibility)
- [How to manage Search Attributes using the TypeScript SDK](/develop/typescript/platform/observability#visibility)
- [How to manage Search Attributes using the .NET SDK](/develop/dotnet/platform/observability#search-attributes)

:::

- To get a list of Search Attributes using the Temporal CLI on a self-hosted Temporal Service, issue `temporal operator search-attribute list`.
  On Temporal Cloud, issue [`temporal cloud namespace search-attribute list --namespace <namespace>.<account>`](/cli/command-reference/cloud/namespace#search-attribute-list).

After you add and set your Search Attributes, use your default or custom Search Attributes in a List Filter.

{/* commenting out this part. added this detail in how to create a custom search attribute under clusters.
The [temporalio/auto-setup](https://hub.docker.com/r/temporalio/auto-setup) Docker image uses a pre-defined set of custom Search Attributes that are handy for testing.
Their names indicate their types:

- CustomBoolField
- CustomDatetimeField
- CustomDoubleField
- CustomIntField
- CustomKeywordField
- CustomTextField
  */}
