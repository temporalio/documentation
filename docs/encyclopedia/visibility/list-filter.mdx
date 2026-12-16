---
id: list-filter
title: List Filter
description: This guide on Temporal List Filters explains how to set up, configure, and use the List Filter API in Temporal Server versions. Filter and retrieve Workflow Executions, apply supported operators, and optimize queries for efficiency.
slug: /list-filter
toc_max_heading_level: 4
tags:
  - Concepts
  - Visibility
---

This page discusses [List Filter](#list-filter).

## What is a List Filter? {/* #list-filter */}

The [Visibility](/temporal-service/visibility) List API requires you to provide a List Filter as an SQL-like string parameter.

A List Filter includes [Search Attribute](/search-attribute) names, Search Attribute values, and [operators](#supported-operators) so that it can retrieve a filtered list of Workflow Executions from the Visibility Store.

List Filter [Search Attribute](/search-attribute) names are case sensitive.
A single [Namespace](/namespaces) scopes each List Filter.

A List Filter using a time range provides a resolution of 1 ns on [Elasticsearch](/self-hosted-guide/visibility/elasticsearch) and 1 µs for [SQL databases](/self-hosted-guide/visibility).

### Supported operators

List Filters support the following operators:

- **`=, !=, >, >=, <, <=`**
- **`AND, OR, NOT, ()`**
- **`BETWEEN ... AND`**
- **`IN`, `NOT IN`**
- **`STARTS_WITH`, `NOT STARTS_WITH`**

:::note

The **ORDER BY** operator is currently not supported in Temporal Cloud.

The default ordering is: `ClosedTime DESC NULL FIRST`, `StartTime DESC`. {/* `RunID DESC` depends on which visibility store is used. */}

Custom Search Attributes of the `Text` type cannot be used in **ORDER BY** clauses.

:::

### Relative time {/* #relative-time */}

`NOW()` resolves to the current time when the Temporal Service runs the List Filter.
Use it in place of a timestamp for any Datetime Search Attribute, such as `StartTime`, `CloseTime`, `ExecutionTime`, or a custom Datetime attribute.

Add or subtract a duration in single quotes to offset from `NOW()`:

```sql
StartTime > NOW() - '24h'
```

```sql
ExecutionStatus = 'Failed' and CloseTime > NOW() - '5m'
```

```sql
StartTime between NOW() - '1h' and NOW()
```

```sql
CustomDatetimeField < NOW()
```

A duration uses the following units:

| Unit         | Meaning                 |
| ------------ | ----------------------- |
| `ns`         | Nanoseconds             |
| `us` or `µs` | Microseconds            |
| `ms`         | Milliseconds            |
| `s`          | Seconds                 |
| `m`          | Minutes                 |
| `h`          | Hours                   |
| `d`          | Days (exactly 24 hours) |

Combine units in one duration, such as `'1h30m'` or `'2d12h'`.
Decimal values such as `'1.5h'` are supported.
An integer without quotes is a duration in nanoseconds: `NOW() - 300000000000` is 5 minutes.

The following rules apply:

- `NOW()` is case-insensitive. Duration units are lowercase: `'5h'` is valid and `'5H'` is not.
- Only `+` and `-` are supported with `NOW()`.
- Quote the duration. `NOW() - 5h` is rejected.
- `NOW()` inside a quoted string is literal text. `WorkflowType = 'NOW()'` matches a Workflow Type named `NOW()`.

`NOW()` resolves once, when the first page of results is fetched.
Every later page of the same List Filter uses that same time, so results do not shift between pages.

:::info Server Version Requirement

Relative time in List Filters requires Temporal Server version 1.33 and greater.

:::

### Partial string match

There are different options for partial string matching when the type of the Search Attribute is [Text](#text) versus [Keyword](#keyword).

#### Text

`Text` Search Attributes support word-level search.
Both stored values and query strings are analyzed by the [Elasticsearch standard analyzer](https://www.elastic.co/guide/en/elasticsearch/reference/current/analysis-standard-analyzer.html), and the `=` operator returns a result if any query token matches any indexed token.

If you need exact matching on identifiers, UUIDs, or other structured strings, use `Keyword` instead.
See [Choose a string type](/search-attribute#choose-a-string-type).

##### Tokenization {/* #text-tokenization */}

The standard analyzer applies [Unicode word boundary rules](https://unicode.org/reports/tr29/) to split values into tokens.
All tokens are lowercased by the analyzer's lowercase filter.

Most punctuation and whitespace act as delimiters.
For example, `order-processing-v2` produces three tokens: `order`, `processing`, `v2`.

The following characters do **not** split when they appear between two letters or between two digits:

| Character | Example | Tokens |
| --- | --- | --- |
| Underscores (`_`) | `payment_retry_handler` | one token |
| Dots (`.`) | `com.example.workflows.ProcessOrder` | one token |
| Colons (`:`) | `alpha:bravo` | one token |
| Apostrophes (`'`) | `it's` | one token |

Dots and colons between digits also stay connected (`v1.2.3` → one token).
However, a dot or colon between a digit and a letter does split: `v1.ProcessOrder` → `v1`, `processorder`.

##### Search matching {/* #text-search-matching */}

The `=` operator on `Text` Search Attributes uses **OR matching**: the query string is tokenized using the same rules as above, and a result is returned if **any** query token matches **any** indexed token.

For example, if you have a custom `Text` Search Attribute named `Description` with either of the following values—

```
my-business-id-foobar
my business id foobar
```

—then the following List Filter matches—

```
Description = 'foobar'
```

—but a partial word does not:

```
// Doesn't match
Description = 'foo'
```

Because the query string is also tokenized, a query like `= "processing-v2"` is split into `processing` and `v2`, matching any workflow that contains **either** token.
This can return unexpected results when tokens are shared across different values.

:::note

Broader tokenizer and matching improvements for `Text` Search Attributes are being evaluated as part of future Visibility enhancements.

:::

#### Keyword

For Search Attributes of type `Keyword` like `WorkflowId`, perform partial string matching using `STARTS_WITH` for prefixes and `BETWEEN` for suffixes.
Use `NOT STARTS_WITH` to exclude Workflow Executions whose value has a given prefix.

- `WorkflowId STARTS_WITH "order-"` matches Workflow IDs with the "order-" prefix, regardless of the following text.

  ```
  order-
  order-1234
  order-abracadabra
  order-~~~abracadabra
  ```

- `WorkflowId BETWEEN "order-" AND "order-~"` matches Workflow IDs that have characters after `order-` with ASCII values lower than `~` (126, the highest-value printable character), such as the following:

  ```
  order-
  order-1234
  order-abracadabra
  ```

  It does not match `order-~~`.

:::note Filter Composition Quick Reference

**Composition**

- Data types:
  - String literals with single or double quotes
  - Numbers (Integer and Floating Point)
  - Booleans
- Comparison: `=`, `!=`, `>`, `>=`, `<`, `<=`
- Expressions/Operators:
  - `IN array`, `NOT IN array`
  - `BETWEEN value AND value`
  - `STARTS_WITH string`, `NOT STARTS_WITH string`
  - `IS NULL`, `IS NOT NULL`
  - `expr AND expr`, `expr OR expr`, `NOT expr`, `( expr )`
- Array: `( comma-separated-values )`

**Please note**

- Wrap attributes with backticks if it contains characters not in
  `[a-zA-Z0-9]`.
- `STARTS_WITH` and `NOT STARTS_WITH` are available only for `Keyword` Search Attributes.
- `IN` and `NOT IN` are available for every Search Attribute type except `Text`.

:::

### Efficient API usage

If the Advanced List Filter API retrieves a substantial number of Workflow Executions (more than 10,000), the response time might be longer.

Beginning with Temporal Server v1.20, you can employ the `CountWorkflow` API to efficiently count the number of [Workflow Executions](/workflow-execution).

To paginate the results using the `ListWorkflow` API, use the page token to retrieve the next page.
Continue until the page token becomes `null`/`nil`.

#### List Filter examples

Here are examples of List Filters set with the [Temporal CLI](/cli/command-reference/workflow#list):

```
WorkflowType = "main.YourWorkflowDefinition" and ExecutionStatus != "Running" and (StartTime > "2021-06-07T16:46:34.236-08:00" or CloseTime > "2021-06-07T16:46:34-08:00")
```

When you use the preceding example, you receive a list of Workflows fulfilling the following criteria:

- Workflow Type is `main.YourWorkflowDefinition`.
- Workflow isn't in a running state.
- Workflow either started after "2021-06-07T16:46:34.236-08:00" or closed after "2021-06-07T16:46:34-08:00".

The following are additional examples of List Filters.

```sql
WorkflowId = '<workflow-id>'
```

```sql
WorkflowId = '<workflow-id>' or WorkflowId = '<another-workflow-id>'
```

```sql
WorkflowId IN ('<workflow-id>', '<another-workflow-id>')
```

```sql
ExecutionStatus NOT IN ('Completed', 'Terminated')
```

```sql
WorkflowId = '<workflow-id>' and ExecutionStatus = 'Running'
```

```sql
WorkflowId = '<workflow-id>' or ExecutionStatus = 'Running'
```

```sql
WorkflowId = '<workflow-id>' and StartTime > '2021-08-22T15:04:05+00:00'
```

```sql
ExecutionTime between '2021-08-22T15:04:05+00:00' and '2021-08-28T15:04:05+00:00'
```

```sql
ExecutionTime < '2021-08-28T15:04:05+00:00' or ExecutionTime > '2021-08-22T15:04:05+00:00'
```

```sql
WorkflowType STARTS_WITH '<workflow-type-prefix>'
```

```sql
WorkflowType NOT STARTS_WITH '<workflow-type-prefix>'
```

#### Standalone Activity Execution List Filter examples

[Standalone Activity Executions](/standalone-activity) use the same List Filter syntax over their own Search Attributes.
Pass these to `ListActivities` and `CountActivities`, or to [`temporal activity list`](/cli/command-reference/activity#list) and [`temporal activity count`](/cli/command-reference/activity#count).
These APIs return Standalone Activity Executions only; Activities that run inside a Workflow are not included.

Find every running Standalone Activity of one Activity Type:

```sql
ActivityType = '<activity-type>' and ExecutionStatus = 'Running'
```

Find the Standalone Activities an operator has [paused](/activity-operations):

```sql
ExecutionStatus = 'Paused'
```

```sql
ExecutionStatus = 'Paused' and ActivityType = '<activity-type>'
```

Find delayed jobs, meaning Standalone Activities whose first Activity Task has not been dispatched yet because of a [Start Delay](/standalone-activity#start-delay):

```sql
ExecutionStatus = 'Running' and ExecutionTime > '2021-08-22T15:04:05+00:00'
```

Find one Standalone Activity by its business identifier:

```sql
ActivityId = '<activity-id>'
```

### Search Attribute aliasing

Temporal prefixes most [default Search Attributes](./search-attributes.mdx#default-search-attribute) with `Temporal` to avoid naming conflicts with custom Search Attributes.
To make it easier to reference default Search Attributes in List Filters, Temporal supports aliasing, which lets you use the non-prefixed name of a default Search Attribute. However, if you choose to define a custom Search Attribute with the same name as the non-prefixed alias of a default Search Attribute, your custom Search Attribute overrides the alias.

:::info Server Version Requirement

Search Attribute aliasing requires Temporal Server version 1.30 and greater.

:::

For example, the default Search Attribute `TemporalWorkflowVersioningBehavior` has the alias `WorkflowVersioningBehavior`. If you haven't defined a custom Search Attribute named `WorkflowVersioningBehavior`, you can use either name in a List Filter, and both refer to the same Search Attribute.

```sql
-- Using the original attribute name
WorkflowVersioningBehavior = 'pinned'

-- Using the Temporal-prefixed alias (equivalent)
TemporalWorkflowVersioningBehavior = 'pinned'
```

#### Alias resolution with custom Search Attributes

When resolving a Search Attribute in a List Filter, Temporal Server checks for matches in the following order:

1. Custom Search Attributes defined in the current Namespace

2. Default Search Attributes

This means that if you define a custom Search Attribute with the same name as the alias of a default Search Attribute, the non `Temporal` prefixed name will refer to your custom attribute. You can still search with the default Search Attribute by using the `Temporal` prefix.

For example, if you have a custom Search Attribute named `SchedulePaused`, List Filters using the following Search Attributes will return different results:

```sql
-- If you have a custom Search Attribute named 'SchedulePaused'
-- This will use your custom attribute, not the default Search Attribute
SchedulePaused = true

-- The original system attribute still works by using the Temporal prefix
TemporalSchedulePaused = true
```

`SchedulePaused` will refer to your custom Search Attribute, while `TemporalSchedulePaused` will refer to the default Search Attribute.

