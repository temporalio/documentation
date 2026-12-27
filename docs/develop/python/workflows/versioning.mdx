---
id: versioning
title: Versioning
sidebar_label: Versioning
description: Ensure deterministic Temporal Workflow execution and safely deploy updates using the Python SDK's patching and Worker Versioning APIs, for scalable long-running Workflows.
slug: /develop/python/workflows/versioning
toc_max_heading_level: 4
tags:
  - Workflows
  - Versioning
  - Patching
  - Python SDK
  - Temporal SDKs
---

import { CaptionedImage } from '@site/src/components';

Since Workflow Executions in Temporal can run for long periods — sometimes months or even years — it's common to need to make changes to a Workflow Definition, even while a particular Workflow Execution is in progress.

The Temporal Platform requires that Workflow Definitions are [deterministic](/workflow-definition#deterministic-constraints). If you make a change to your Workflow code that would cause non-deterministic behavior on Replay, you'll need to use one of our Versioning methods to gracefully update your running Workflows. This only applies to Workflow orchestration logic. Non-deterministic work such as API calls, and database queries should be placed in Activities, which Temporal retries reliably.

With Versioning, you can modify your Workflow Definition so that new executions use the updated code, while existing ones continue running the original version.
There are two primary Versioning methods that you can use:

- [Worker Versioning](/production-deployment/worker-deployments/worker-versioning). The Worker Versioning feature allows you to tag your Workers and programmatically roll them out in versioned deployments, so that old Workers can run old code paths and new Workers can run new code paths.
- [Versioning with Patching](#patching). This method works by adding branches to your code tied to specific revisions. It applies a code change to new Workflow Executions while avoiding disruptive changes to in-progress Workflow Executions.

:::danger
Support for the experimental Worker Versioning method before 2025 was scheduled for removal from Temporal Server in March 2026. Refer to the [latest Worker Versioning docs](/worker-versioning) for guidance. You can still refer to the [Worker Versioning Legacy](/develop/python/workflows/worker-versioning-legacy) docs if needed.
:::

## Worker Versioning

Temporal's [Worker Versioning](/production-deployment/worker-deployments/worker-versioning) feature allows you to tag your Workers and programmatically roll them out in Deployment Versions, so that old Workers can run old code paths and new Workers can run new code paths. This way, you can pin your Workflows to specific revisions, avoiding the need for patching.

## Versioning with Patching {/* #patching */}

### Adding a patch

A Patch defines a logical branch in a Workflow for a specific change, similar to a feature flag.
It applies a code change to new Workflow Executions while avoiding disruptive changes to in-progress Workflow Executions.
When you want to make substantive code changes that may affect existing Workflow Executions, create a patch.

Suppose you have an initial Workflow version called `pre_patch_activity`:

<!--SNIPSTART python-versioning-initial {"highlightedLines": "5,11-14"}-->
[python-sandbox/workflows/versioning/workflow_1_initial.py](https://github.com/temporalio/documentation-sdk-code-examples/blob/main/python-sandbox/workflows/versioning/workflow_1_initial.py)
```py {5,11-14}
from datetime import timedelta
from temporalio import workflow

with workflow.unsafe.imports_passed_through():
    from versioning.activities import pre_patch_activity

@workflow.defn
class MyWorkflow:
    @workflow.run
    async def run(self) -> None:
        self._result = await workflow.execute_activity(
            pre_patch_activity,
            schedule_to_close_timeout=timedelta(minutes=5),
        )

    @workflow.query
    def result(self) -> str:
        return self._result
```
<!--SNIPEND-->

Now, you want to update your code to run `post_patch_activity` instead. This represents your desired end state.

<!--SNIPSTART python-versioning-desired {"highlightedLines": "5,11-14"}-->
[python-sandbox/workflows/versioning/workflow_2_desired.py](https://github.com/temporalio/documentation-sdk-code-examples/blob/main/python-sandbox/workflows/versioning/workflow_2_desired.py)
```py {5,11-14}
from datetime import timedelta
from temporalio import workflow

with workflow.unsafe.imports_passed_through():
    from versioning.activities import post_patch_activity

@workflow.defn
class MyWorkflow:
    @workflow.run
    async def run(self) -> None:
        self._result = await workflow.execute_activity(
            post_patch_activity,
            schedule_to_close_timeout=timedelta(minutes=5),
        )

    @workflow.query
    def result(self) -> str:
        return self._result
```
<!--SNIPEND-->

The problem is that you cannot deploy `post_patch_activity` directly until you're certain there are no more running Workflows created using the `pre_patch_activity` code, otherwise you are likely to cause a nondeterminism error.
Instead, you'll need to deploy `post_patched_activity` and use the [patched](https://python.temporal.io/temporalio.workflow._context.html#patched) function to determine which version of the code to execute.

Patching is a three-step process:

1. Patch in any new, updated code using the `patched()` function. Run the new patched code alongside old code.
2. Remove old code and use `deprecate_patch()` to mark a particular patch as deprecated.
3. Once there are no longer any open Workflow Executions of the previous version of the code, remove `deprecate_patch()`.
   Let's walk through this process in sequence.

### Patching in new code {/* #using-patched-for-workflow-history-markers */}

Using `patched` inserts a marker into the Event History.
During Replay, if a Worker encounters a history with that marker, it will fail the Workflow task when the Workflow code doesn't produce the same patch marker (in this case, `my-patch`).
This ensures you can safely deploy code from `post_patch_activity` as a "feature flag" alongside the original version (`pre_patch_activity`).

<!--SNIPSTART python-versioning-patched {"highlightedLines": "12-21"}-->
[python-sandbox/workflows/versioning/workflow_3_patched.py](https://github.com/temporalio/documentation-sdk-code-examples/blob/main/python-sandbox/workflows/versioning/workflow_3_patched.py)
```py {12-21}
from datetime import timedelta
from temporalio import workflow

with workflow.unsafe.imports_passed_through():
    from versioning.activities import post_patch_activity, pre_patch_activity


@workflow.defn
class MyWorkflow:
    @workflow.run
    async def run(self) -> None:
        if workflow.patched("my-patch"):
            self._result = await workflow.execute_activity(
                post_patch_activity,
                schedule_to_close_timeout=timedelta(minutes=5),
            )
        else:
            self._result = await workflow.execute_activity(
                pre_patch_activity,
                schedule_to_close_timeout=timedelta(minutes=5),
            )

    @workflow.query
    def result(self) -> str:
        return self._result
```
<!--SNIPEND-->

### Deprecating patches {/* #deprecated-patches */}

After ensuring that all Workflows started with `pre_patch_activity` code have left retention, you can [deprecate the patch](https://python.temporal.io/temporalio.workflow._context.html#deprecate_patch).

Once your Workflows are no longer running the pre-patch code paths, you can deploy your code with `deprecate_patch()`.
These Workers will be running the most up-to-date version of the Workflow code, which no longer requires the patch.
Deprecated patches serve as a bridge between the final stage of the patching process and the final state that no longer has patches. They function similarly to regular patches by adding a marker to the Event History. However, this marker won't cause a replay failure when the Workflow code doesn't produce it.

<!--SNIPSTART python-versioning-deprecated {"highlightedLines": "12"}-->
[python-sandbox/workflows/versioning/workflow_4_deprecated.py](https://github.com/temporalio/documentation-sdk-code-examples/blob/main/python-sandbox/workflows/versioning/workflow_4_deprecated.py)
```py {12}
from datetime import timedelta
from temporalio import workflow

with workflow.unsafe.imports_passed_through():
    from versioning.activities import post_patch_activity


@workflow.defn
class MyWorkflow:
    @workflow.run
    async def run(self) -> None:
        workflow.deprecate_patch("my-patch")
        self._result = await workflow.execute_activity(
            post_patch_activity,
            schedule_to_close_timeout=timedelta(minutes=5),
        )

    @workflow.query
    def result(self) -> str:
        return self._result
```
<!--SNIPEND-->

### Removing a patch {/* #deploy-new-code */}

Once your pre-patch Workflows have left retention, you can then safely deploy Workers that no longer use either the `patched()` or `deprecate_patch()` calls:

<!--SNIPSTART python-versioning-desired {"selectedLines": ["7-14"]}-->
[python-sandbox/workflows/versioning/workflow_2_desired.py](https://github.com/temporalio/documentation-sdk-code-examples/blob/main/python-sandbox/workflows/versioning/workflow_2_desired.py)
```py
# ...
@workflow.defn
class MyWorkflow:
    @workflow.run
    async def run(self) -> None:
        self._result = await workflow.execute_activity(
            post_patch_activity,
            schedule_to_close_timeout=timedelta(minutes=5),
        )
```
<!--SNIPEND-->

Patching allows you to make changes to currently running Workflows.
It introduces compatible changes without causing non-determinism errors.

### Detailed description of the `patched()` function

This video provides an overview of how the `patched()` function works:

<div style={{ position: "relative", paddingBottom: "56.25%", height: 0 }}>
  <iframe
    src="https://www.youtube.com/embed/videoseries?list=PLytZkHFJwKUdfxFQnuo0Fson0QM0VL9hL"
    style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
    frameBorder="0"
    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
    allowFullScreen>
  </iframe>
</div>
<br/>
For a more in-depth explanation, refer to the [Patching](/patching) Encyclopedia entry.

### Workflow cutovers

To understand why Patching is useful, it's helpful to demonstrate cutting over an entire Workflow.

Since incompatible changes only affect open Workflow Executions of the same type, you can avoid determinism errors by creating a whole new Workflow when making changes.
To do this, you can copy the Workflow Definition function, giving it a different name, and register both names with your Workers.

For example, you would duplicate `PizzaWorkflow` as `PizzaWorkflowV2`:

<!--SNIPSTART python-versioning-cutover-workflows-->
[python-sandbox/workflows/versioning/pizza_workflows.py](https://github.com/temporalio/documentation-sdk-code-examples/blob/main/python-sandbox/workflows/versioning/pizza_workflows.py)
```py
@workflow.defn(name="PizzaWorkflow")
class PizzaWorkflow:
    @workflow.run
    async def run(self, name: str) -> str:
        # this function contains the original code
        return f"Pizza for {name}"

@workflow.defn(name="PizzaWorkflowV2")
class PizzaWorkflowV2:
    @workflow.run
    async def run(self, name: str) -> str:
        # this function contains the updated code
        return f"Pizza with extra cheese for {name}"
```
<!--SNIPEND-->

You would then need to update the Worker configuration, and any other identifier strings, to register both Workflow Types:

<!--SNIPSTART python-versioning-cutover-worker-->
[python-sandbox/workflows/versioning/pizza_worker.py](https://github.com/temporalio/documentation-sdk-code-examples/blob/main/python-sandbox/workflows/versioning/pizza_worker.py)
```py
worker = Worker(
    client,
    task_queue="your-task-queue",
    workflows=[PizzaWorkflow, PizzaWorkflowV2],
)
```
<!--SNIPEND-->

The downside of this method is that it requires you to duplicate code and to update any commands used to start the Workflow.
This can become impractical over time.
This method also does not provide a way to version any still-running Workflows -- it is essentially just a cutover, unlike Patching.

### Testing a Workflow for replay safety

To determine whether your Workflow needs a patch, or that you've patched it successfully, you should incorporate [Replay Testing](/develop/python/best-practices/testing-suite#replay).
