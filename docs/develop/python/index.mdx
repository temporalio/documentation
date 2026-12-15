---
id: index
title: Python SDK developer guide
slug: /develop/python
sidebar_label: Python SDK
description: Temporal Python SDK essentials, including decorated Workflow classes and Activity functions, the Workflow sandbox, and sync versus async Activities.
toc_max_heading_level: 4
tags:
  - Python SDK
  - Temporal SDKs
---

import * as Components from '@site/src/components';

<NoZoom>

![Python SDK Banner](/img/assets/banner-python-temporal.png)

</NoZoom>

The Temporal Python SDK, published on PyPI as `temporalio`, lets you write Workflows as Python classes and Activities as
Python functions.

## Install and get started

The [Quickstart](/develop/python/set-up-your-local-python) installs the SDK, starts a local Temporal Service, and runs a
Workflow that calls an Activity. Then continue with these pages:

- [Activity basics](/develop/python/activities/basics)
- [Workflow basics](/develop/python/workflows/basics)
- [Start an Activity Execution](/develop/python/activities/execution)
- [Run a Worker](/develop/python/workers/run-worker-process)

## Temporal code in Python

To define an Activity, decorate a function with `@activity.defn`. An Activity can do anything a regular function can,
such as call an API or write to a database:

<!--SNIPSTART python-quickstart-activity-->
[python-sandbox/activities.py](https://github.com/temporalio/documentation-sdk-code-examples/blob/main/python-sandbox/activities.py)
```py
from temporalio import activity

@activity.defn
async def greet(name: str) -> str:
    return f"Hello {name}"
```
<!--SNIPEND-->

To define a Workflow, decorate a class with `@workflow.defn` and its entry point method with `@workflow.run`. The
Workflow calls the Activity with `workflow.execute_activity()` and sets a timeout on it:

<!--SNIPSTART python-quickstart-workflow-->
[python-sandbox/workflows.py](https://github.com/temporalio/documentation-sdk-code-examples/blob/main/python-sandbox/workflows.py)
```py
from datetime import timedelta
from temporalio import workflow

with workflow.unsafe.imports_passed_through():
    from activities import greet

@workflow.defn
class SayHelloWorkflow:
    @workflow.run
    async def run(self, name: str) -> str:
        return await workflow.execute_activity(
            greet,
            name,
            schedule_to_close_timeout=timedelta(seconds=10),
        )
```
<!--SNIPEND-->

A Worker registers the Workflow and the Activity, then polls a Task Queue for work.

## Features of Temporal in Python

Workflow Definitions run in a sandbox that raises an error when Workflow code makes a known non-deterministic call, such
as reading the system clock. Pass your Activity and data model modules through the sandbox with
`workflow.unsafe.imports_passed_through()`, as the example does. See
[Python SDK sandbox](/develop/python/best-practices/python-sdk-sandbox).

An Activity can be an `async def` function or a regular function. Write an Activity that makes blocking calls as a
regular function, because a blocking call in an `async def` Activity stalls every other task on the Worker's event loop.
See [Sync vs async](/develop/python/best-practices/python-sdk-sync-vs-async).

## Temporal Python technical resources

- [Python SDK Quickstart - Setup Guide](/develop/python/set-up-your-local-python)
- [Python API Documentation](https://python.temporal.io)
- [Python SDK Code Samples](https://github.com/temporalio/samples-python)
- [Python SDK GitHub](https://github.com/temporalio/sdk-python)
- [Python SDK integrations](/develop/python/integrations)
- [Temporal 101 in Python Free Course](https://learn.temporal.io/courses/temporal_101/python/)
- [Build a Job Queue with Standalone Activities Tutorial](https://learn.temporal.io/tutorials/python/standalone-activities/)

## Get connected with the Temporal Python community

- [Temporal Python Community Slack](https://app.slack.com/client/TNWA8QCGZ)
- [Python SDK Forum](https://community.temporal.io/tag/python-sdk)
