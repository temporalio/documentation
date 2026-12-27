---
id: claude-agent-sdk
title: Claude Agent SDK integration
sidebar_label: Claude Agent SDK
toc_max_heading_level: 3
tags:
  - Claude Agent SDK
  - Python SDK
  - Temporal SDKs
description: Drive Claude Code agents from Temporal Workflows with the Claude Agent SDK and the Temporal Python SDK plugin.
---

import { ReleaseNoteHeader } from '@site/src/components';

Temporal's integration with the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) gives you the same
tools, agent loop, and context management that power Claude Code, programmable in a Temporal Workflow.

The Claude Agent SDK allows you to drive the Claude Code agent from your own application, in a process you operate.
Temporal provides the durable execution of the hooks, tools, and prompts to steer the agent.

Code snippets on this page are based on the
[Claude Agent SDK samples directory](https://github.com/temporalio/samples-python/tree/main/claude_agent_sdk_plugin).

<ReleaseNoteHeader type="prerelease" />

## Get started

**Prerequisites**

- This guide assumes you are familiar with the Claude Agent SDK. If you are not, refer to the
  [Claude Agent SDK documentation](https://code.claude.com/docs/en/agent-sdk/overview).
- If you are new to Temporal, read [Understanding Temporal](/evaluate/understanding-temporal) or take the
  [Temporal 101](https://learn.temporal.io/courses/temporal_101/) course.
- Set up your local development environment by following
  [Set up your local development environment](/develop/python/set-up-your-local-python). Leave the Temporal development
  server running if you want to test your code locally.
- Use Python, the Temporal Python SDK, and the Claude Agent SDK versions that satisfy the integration's
  [package requirements](https://github.com/temporalio/ai-integrations/blob/main/python/claude_agent_sdk/pyproject.toml).

**Install the Claude Agent SDK integration**

Install the [`temporalio-claude-agent-sdk`](https://pypi.org/project/temporalio-claude-agent-sdk/) package.

```bash
uv add temporalio-claude-agent-sdk
```

## Drive Claude Code from a Workflow

To drive Claude Code from a Workflow, create a `TemporalClaudeSDKClient` with your options, then call `query()` to send
Claude Code a prompt.

`TemporalClaudeSDKClient` is a [`ClaudeSDKClient`](https://code.claude.com/docs/en/agent-sdk/sessions#python-claudesdkclient)
that handles the communication between your Worker process and the Claude Code process using Activities. If the
connection between them is lost partway through a turn, the client automatically establishes a new connection and
repeats the turn. To configure the communication and learn how recovery works, see
[Manage the connection to Claude Code](#manage-the-connection-to-claude-code).

<!--SNIPSTART python-claude-agent-sdk-client-->
[claude_agent_sdk_plugin/structured_output/workflow.py](https://github.com/temporalio/samples-python/blob/main/claude_agent_sdk_plugin/structured_output/workflow.py)
```py
async with TemporalClaudeSDKClient(options) as client:
    await client.query(prompt)
```
<!--SNIPEND-->

:::warning

Don't put secrets in `options.env`, because its values are recorded in Event History as Activity input.
Instead, set secrets in the environment of the process that runs Claude Code. To keep them away from Claude Code itself,
use an egress proxy that injects credentials.

:::

Register a `ClaudeAgentSDKPlugin` on the Worker. The plugin configures the Activities that `TemporalClaudeSDKClient`
uses to communicate with Claude Code.

<!--SNIPSTART python-claude-agent-sdk-worker-->
[claude_agent_sdk_plugin/structured_output/run_worker.py](https://github.com/temporalio/samples-python/blob/main/claude_agent_sdk_plugin/structured_output/run_worker.py)
```py
worker = Worker(
    client,
    task_queue="claude-agent-sdk-structured-output",
    workflows=[TriageTicketWorkflow],
    plugins=[ClaudeAgentSDKPlugin()],
)
```
<!--SNIPEND-->

## Provide custom tools

In addition to Claude Code's built-in tools, the Claude Agent SDK lets you define
[custom tools](https://code.claude.com/docs/en/agent-sdk/custom-tools) through an in-process MCP server. With the Temporal
integration, custom tools you define in the Workflow benefit from durable execution.

The [tools sample](https://github.com/temporalio/samples-python/tree/main/claude_agent_sdk_plugin/tools) shows how to
define custom tools and provide them to Claude Code. Tool functions run in the Workflow, so the sample's `get_weather`
tool invokes an Activity to perform non-deterministic operations, such as calling an external API.

:::note

When you configure permissions for your tools, such as `allowed_tools`, use each tool's
[fully qualified name](https://code.claude.com/docs/en/agent-sdk/mcp#tool-naming-convention).

:::

## Add guardrails to agent behavior

**Intercept agent behavior with hooks**

The Claude Agent SDK lets you intercept and customize agent behavior at key execution points with
[hooks](https://code.claude.com/docs/en/agent-sdk/hooks#available-hooks). With the Temporal integration, hooks you
define in the Workflow benefit from durable execution.

The [hooks sample](https://github.com/temporalio/samples-python/tree/main/claude_agent_sdk_plugin/hooks) shows how to
define a hook and provide it to Claude Code. Hook callbacks run in the Workflow, so the sample's `PreToolUse` hook
invokes an Activity to perform non-deterministic operations, such as calling an external audit service.

**Add human approval**

The Claude Agent SDK lets you provide a
[`can_use_tool`](https://code.claude.com/docs/en/agent-sdk/user-input#detect-when-claude-needs-input) callback that
Claude Code invokes when it needs your application to approve or deny a tool call. It's the
[last step](https://code.claude.com/docs/en/agent-sdk/permissions#how-permissions-are-evaluated) in how Claude Code
evaluates permissions, so it only runs when hooks, permission rules, and the permission mode haven't already decided.
Unlike hooks, which have a time limit, the callback can run as long as it needs. It can wait for a person to approve
through a Signal or Update, or run a Child Workflow to evaluate the tool.

The [human-in-the-loop sample](https://github.com/temporalio/samples-python/tree/main/claude_agent_sdk_plugin/human_in_the_loop)
shows how to provide a `can_use_tool` callback to Claude Code that waits for a person's decision. A Query shows the
pending tool call, and an Update approves or denies it. The Workflow remembers each decision, so a turn repeated after
the connection is lost doesn't ask again for a tool call a person already decided.

## Stream responses to clients

To get streamed responses from Claude Code, enable the `include_partial_messages` option in the options you pass to
`TemporalClaudeSDKClient`.

<!--SNIPSTART python-claude-agent-sdk-streaming-options-->
[claude_agent_sdk_plugin/streaming/workflow.py](https://github.com/temporalio/samples-python/blob/main/claude_agent_sdk_plugin/streaming/workflow.py)
```py
options = ClaudeAgentOptions(include_partial_messages=True, setting_sources=[])
```
<!--SNIPEND-->

Provide a topic to publish events to in the `query_context` of your query.

<!--SNIPSTART python-claude-agent-sdk-streaming-query-->
[claude_agent_sdk_plugin/streaming/workflow.py](https://github.com/temporalio/samples-python/blob/main/claude_agent_sdk_plugin/streaming/workflow.py)
```py
await client.query(prompt, query_context="events")
```
<!--SNIPEND-->

Create a custom
[`ConnectionHooks`](https://github.com/temporalio/ai-integrations/blob/f0d08cd0363555a1911bce92eea2774fa89a5aae/python/claude_agent_sdk/src/temporalio/claude_agent_sdk/_types.py#L51)
class with an `on_message` method. In this example, the `on_message` hook publishes events to a stream, but you can
extend it for other use cases as well.

<!--SNIPSTART python-claude-agent-sdk-streaming-connection-hooks-->
[claude_agent_sdk_plugin/streaming/connection_hooks.py](https://github.com/temporalio/samples-python/blob/main/claude_agent_sdk_plugin/streaming/connection_hooks.py)
```py
class PublishStreamEvents(ConnectionHooks):
    """Publish each stream event from Claude Code to the topic the query context names."""

    async def on_message(self, message: Output, query_context: Any) -> None:
        if message.get("type") != "stream_event" or query_context is None:
            return

        async with WorkflowStreamClient.from_within_activity() as stream:
            stream.topic(query_context).publish(message)
```
<!--SNIPEND-->

Pass the class to `ClaudeAgentSDKPlugin` as `connection_hooks` when you register it on the Worker.

<!--SNIPSTART python-claude-agent-sdk-streaming-worker-->
[claude_agent_sdk_plugin/streaming/run_worker.py](https://github.com/temporalio/samples-python/blob/main/claude_agent_sdk_plugin/streaming/run_worker.py)
```py
worker = Worker(
    client,
    task_queue="claude-agent-sdk-streaming",
    workflows=[StreamingWorkflow],
    plugins=[ClaudeAgentSDKPlugin(connection_hooks=PublishStreamEvents)],
)
```
<!--SNIPEND-->

For the complete sample, including clients subscribing to the [Workflow Stream](/develop/python/workflows/workflow-streams),
see the [streaming sample](https://github.com/temporalio/samples-python/tree/main/claude_agent_sdk_plugin/streaming).

## Reference and troubleshooting

### Manage the connection to Claude Code

`ClaudeAgentSDKPlugin` routes Activities for you. A Worker holds each connection to Claude Code, so every Activity for
that connection has to run on that Worker. The plugin starts a private Worker with its own Task Queue next to each
Worker. When the Workflow connects, it reserves a slot on one private Worker, and every Activity for that connection runs
on that Worker's Task Queue.

#### TemporalTransport

`TemporalTransport` is a [Claude Agent SDK transport](https://code.claude.com/docs/en/agent-sdk/python#transport) that
communicates with Claude Code through Activities, so the Workflow can replay safely.

#### Transport hooks

Transport hooks run Workflow callbacks at points in Claude Code's lifecycle, such as before
it starts and after each turn. Each callback receives the private Task Queue of the Worker that owns the connection, so
it can run Activities on that Worker. To add them, pass a
[`TransportHooks`](https://github.com/temporalio/ai-integrations/blob/f0d08cd0363555a1911bce92eea2774fa89a5aae/python/claude_agent_sdk/src/temporalio/claude_agent_sdk/_types.py#L36)
dictionary as `hooks` to `TemporalClaudeSDKClient` or `TemporalTransport`.

The [custom connector sample](https://github.com/temporalio/samples-python/tree/main/claude_agent_sdk_plugin/plugin_with_custom_transport)
uses transport hooks to create its Docker Sandbox and to save and restore the session transcript and workspace.

#### Connector

By default, Claude Code runs in a separate subprocess started by the Worker, with the Worker's user, environment, and
files. The Claude Agent SDK documents this as its
[subprocess model](https://code.claude.com/docs/en/agent-sdk/hosting#the-subprocess-model). To run Claude Code somewhere
else, such as a container, a VM, or a remote host, give the plugin a custom connector that implements the
[`Connector`](https://github.com/temporalio/ai-integrations/blob/f0d08cd0363555a1911bce92eea2774fa89a5aae/python/claude_agent_sdk/src/temporalio/claude_agent_sdk/_types.py#L97)
protocol.

The [custom connector sample](https://github.com/temporalio/samples-python/tree/main/claude_agent_sdk_plugin/plugin_with_custom_transport)
runs Claude Code in a [Docker Sandbox](https://docs.docker.com/ai/sandboxes/), providing an isolation boundary between
the Worker and Claude Code. Its connector sets up the Docker Sandbox and uses `SubprocessConnector` to run `sbx` as the
local process.

#### Recover when the connection is lost

`TemporalClaudeSDKClient` recovers from a lost connection for you. If Claude Code exits or its Worker stops, the client
starts Claude Code again, resumes the session after the last finished turn, and sends the interrupted turn's prompt
again.

If you don't need recovery, you can pass a `TemporalTransport` as the `transport` argument to `query()` or the
`ClaudeSDKClient` constructor, using the same options for both the transport and the Claude Agent SDK call. Then a lost
connection to Claude Code raises an `ActivityError` in the Workflow, and handling it is up to you. Errors from Claude Code
also arrive as Temporal's `ActivityError`, not as the Claude Agent SDK's `ProcessError` or `CLIJSONDecodeError`.

:::caution

Make sure the session files and workspace of the lost Claude Code process are moved to the host of the new one. You can
use [transport hooks](#transport-hooks) to save them after each turn and restore them before the new process starts.

Because Claude Code repeats interrupted turns, tools, hooks, and approval requests may run more than once. Make tools
and hooks safe to repeat, and decide whether a repeated approval request reuses the earlier decision or asks again.

:::

### Feature support

Other Claude Agent SDK features that need no changes for Temporal can be used as usual, subject to the limitations below.

| Feature | Support | Notes |
| --- | --- | --- |
| Custom tools | Supported | In-process MCP tool functions run in the Workflow and must be deterministic. |
| Hooks | Supported | Hook callbacks run in the Workflow and must be deterministic. |
| Tool approvals | Supported | The `can_use_tool` callback runs in the Workflow and must be deterministic. |
| Streaming | Supported | Use `ConnectionHooks` instead of `receive_messages()` to publish messages to clients. |
| Fork sessions | Supported | |
| Subagents | Supported | |
| Structured output | Supported | |
| OpenTelemetry | Supported | Register `OpenTelemetryPlugin` before `ClaudeAgentSDKPlugin` and enable [Claude Code tracing](https://code.claude.com/docs/en/agent-sdk/observability) where it runs. |
| `ClaudeAgentOptions.stderr` | Not supported | Leave this option unset. To capture Claude Code's stderr on the Worker, pass a callback to the connector, for example `ClaudeAgentSDKPlugin(connector=SubprocessConnector(stderr=logger.info))`. |
| `settings` as a file path | Not supported | Pass a JSON object string instead of a file path. |

### Composing with other plugins

You can register `ClaudeAgentSDKPlugin` alongside other Temporal plugins. Plugins configure the Worker in registration
order, so check each plugin's documentation for ordering requirements.

For example, the [OpenTelemetry sample](https://github.com/temporalio/samples-python/tree/main/claude_agent_sdk_plugin/open_telemetry)
traces a Workflow and the Claude Code it runs as one OpenTelemetry trace.

### Configuration

Import `TemporalClaudeSDKClient`, `ClaudeAgentSDKPlugin`, `TemporalTransport`, and the connector and hook APIs from
`temporalio.claude_agent_sdk`.

| API | Option | Default | Behavior |
| --- | --- | --- | --- |
| `ClaudeAgentSDKPlugin` | `connector` | `SubprocessConnector()` | Starts and connects to Claude Code. Provide a custom connector to run it in another environment. |
| `ClaudeAgentSDKPlugin` | `max_connections` | `10` | The maximum number of Claude Code connections each private Worker runs at once. When a private Worker is full, the Workflow retries on another private Worker. |
| `ClaudeAgentSDKPlugin` | `connection_hooks` | None | Hooks that run in the Activity that manages the connection to Claude Code. |
| `ClaudeAgentSDKPlugin` | `hook_activities` | None | Activities that the transport hooks depend on. |
| `SubprocessConnector` | `stderr` | None | A callback for each line of Claude Code's stderr output on the Worker. |
| `TemporalClaudeSDKClient` and `TemporalTransport` | `options` | `ClaudeAgentOptions()`, required for `TemporalTransport` | Claude Agent SDK options. When you use `TemporalTransport` with `ClaudeSDKClient`, pass the same options to both. |
| `TemporalClaudeSDKClient.query()` | `query_context` | None | Context passed to `ConnectionHooks.on_message`. |
| `TemporalClaudeSDKClient` and `TemporalTransport` | `hooks` | None | Hooks that run at different points in Claude Code's lifecycle. |
| `TemporalClaudeSDKClient` and `TemporalTransport` | `activity_options` | None | Configures Activity options for the Activities that manage the connection to Claude Code. |

### Troubleshoot errors

The integration raises these errors in the Workflow.

| Error | Meaning |
| --- | --- |
| `ApplicationError` `Could not connect to Claude Code after 3 attempts.` | Claude Code didn't start on any of three attempts, 30 seconds apart, so the Workflow fails. Check that the Claude Code executable is available where the connector runs it, and the connector's logs. |
| `ApplicationError` `Configure stderr through the plugin's connector.` | `ClaudeAgentOptions.stderr` is set. Leave it unset and pass a callback to the connector. |
| `ApplicationError` `needs options.settings to be a JSON object, not a file path` | `settings` is a file path. Pass a JSON object string instead. |
| `ApplicationError` `Streamed prompts are not currently supported.` | `TemporalClaudeSDKClient` received a prompt that isn't a string. Pass the prompt as a string. |

## Resources

- [Claude Agent SDK plugin source](https://github.com/temporalio/ai-integrations/tree/main/python/claude_agent_sdk)
- [`temporalio-claude-agent-sdk` on PyPI](https://pypi.org/project/temporalio-claude-agent-sdk/)
- [Claude Agent SDK documentation](https://code.claude.com/docs/en/agent-sdk/overview)
- [Claude Agent SDK plugin samples](https://github.com/temporalio/samples-python/tree/main/claude_agent_sdk_plugin)
