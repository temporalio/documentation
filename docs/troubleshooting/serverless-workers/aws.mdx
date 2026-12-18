---
id: aws
title: Troubleshoot Serverless Workers on AWS
sidebar_label: AWS
description:
  Diagnose invocation failures for Temporal Serverless Workers on AWS Lambda and Amazon Bedrock AgentCore Runtime.
slug: /troubleshooting/serverless-workers/aws
toc_max_heading_level: 4
tags:
  - Workers
  - Serverless
  - Troubleshooting
  - AWS Lambda
  - Amazon Bedrock AgentCore
---

import { ReleaseNoteHeader } from '@site/src/components';

<ReleaseNoteHeader featureName="serverlessWorkersLambda">
  AWS Lambda support is in Public Preview. Amazon Bedrock AgentCore Runtime support is in Pre-release.
</ReleaseNoteHeader>

When a Task Queue needs more Worker capacity, Temporal invokes the Lambda function or Amazon Bedrock AgentCore Runtime
endpoint configured for the Worker Deployment Version. Start with the checks for your compute provider.

- For AWS Lambda, [check whether the function is being invoked](#is-lambda-invoked).
- For AgentCore, [validate the Runtime connection](/production-deployment/worker-deployments/serverless-workers/agentcore#create-worker-deployment-version)
  and [verify Worker startup](/production-deployment/worker-deployments/serverless-workers/agentcore#verify-worker-startup).

[Update the default policy for your AWS project account](#new-signup-accounts) if it blocks Temporal from assuming
the invocation role for Lambda or AgentCore.

For Worker Pools on GCP Cloud Run, see
[Troubleshoot Serverless Workers on GCP Cloud Run](/troubleshooting/serverless-workers/cloud-run).

A successful AWS Lambda invocation proceeds in this order.

1. You deploy the Worker function on Lambda.
2. You configure a [Worker Deployment Version](/worker-versioning#deployment-versions) with a compute provider. This starts a [Worker Controller Instance (WCI)](/serverless-workers#how-invocation-works) Workflow and a validation invocation of the Lambda function.
3. The Lambda polls the Temporal Service successfully, binding the [Task Queue](/task-queue) configured on the Worker to the Worker Deployment Version.
4. The WCI continuously monitors the associated Task Queue on a schedule. The [Matching Service](/temporal-service/temporal-server#matching-service) also notifies the WCI Workflow of sync match failures immediately as they happen.
5. A Task arrives on the Task Queue and the WCI detects the backlog.
6. The WCI invokes the Lambda function.
7. The Lambda function starts, the Worker connects to Temporal and polls the Task Queue.
8. The Worker processes Tasks and shuts down gracefully.

If no check below matches what you are seeing, or they all pass, [check for AWS-side issues](#check-aws-issues).

## Is the Lambda function being invoked? {/* #is-lambda-invoked */}

Check the Lambda function's CloudWatch metrics or invocation logs.

In the AWS Console, go to **Lambda > Functions > your function > Monitor**. Look for recent invocations in the
**Invocations** graph. You can also check **CloudWatch > Log groups > /aws/lambda/your-function-name** for execution
logs.

If there are no invocations, continue to [Lambda is not being invoked](#lambda-not-invoked).

If the Lambda is being invoked but Workflows are not progressing, skip to
[Lambda is invoked but Tasks are not completing](#lambda-invoked-not-completing).

## Lambda is not being invoked {/* #lambda-not-invoked */}

Work through the following checks in order.

### Validate the connection to Lambda {/* #validate-connection */}

Start by verifying that Temporal can reach the Lambda function. In the Temporal UI, go to **Workers > Deployments > select your
deployment**, open the **Actions** menu on the version, and click **Validate Connection**.

A successful validation confirms that the Worker Deployment Version has a compute provider configured, that Temporal can assume the invocation role, and that the Lambda function can be invoked.

Validate Connection reports one of the following failure modes:

- **No compute provider configured.** No [Worker Controller Instance (WCI)](/serverless-workers#how-invocation-works) Workflow exists and the Lambda is never
  automatically invoked. A common cause is manually invoking the Lambda function before creating the Worker Deployment
  Version in the UI or CLI. The Worker connects and polls, which registers the version on the server, but without a compute provider.
  To fix the issue, create or update the Worker Deployment Version with the compute provider flags as described in the
  [deploy guide](/production-deployment/worker-deployments/serverless-workers/aws-lambda#create-worker-deployment-version).

- **Invalid connection.** Temporal cannot assume the invocation role or reach the Lambda function.

  1. Compare the Lambda function ARN and invocation role ARN in the Worker Deployment Version configuration with the
     ARNs from your AWS setup. Check that the
     [invocation role's trust policy](/production-deployment/worker-deployments/serverless-workers/aws-lambda#configure-iam)
     includes the Temporal principals and that the External ID matches the Worker Deployment Version configuration.
  2. If those settings are correct and `sts:AssumeRole` still returns `AccessDenied`, give the invocation role ARN to
     your AWS Organizations administrator. Ask them to check whether a
     [resource control policy (RCP)](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_rcps.html)
     on the account, an organizational unit above it, or the organization root denies the request.
  3. If the administrator identifies `ManagedAccountResourceControlPolicy` as the cause, follow the steps to
     [update the default policy for an AWS project account](#new-signup-accounts). For other RCPs that block the
     request, ask the administrator to exempt the Temporal principals in the role's trust policy from the deny
     statement.

- **Task Queue not registered.** The Lambda invokes successfully but the Worker errors before registering its Task Queue. Check the Lambda function's CloudWatch logs for configuration or runtime errors (missing environment variables, incorrect TLS configuration, missing dependencies). The server binds a Task Queue to a Worker Deployment Version when a Worker successfully connects and polls. Without a successful poll, the binding is never created and the WCI cannot route Tasks to the version.

  If the version was recently created, the Worker may still be starting up. Wait a moment and retry.

You can also check Task Queue bindings from the CLI (v1.10.0 or later):

```bash
temporal worker deployment version describe \
  --namespace <NAMESPACE> \
  --deployment-name <DEPLOYMENT_NAME> \
  --build-id <BUILD_ID> \
  --report-task-queue-stats
```

#### Update the default policy for an AWS project account {/* #new-signup-accounts */}

[Sign up for AWS (new)](https://docs.aws.amazon.com/accounts/latest/reference/sign-up-for-aws.html#compare-sign-up-options)
creates project accounts with an
[AWS-managed RCP](https://docs.aws.amazon.com/accounts/latest/reference/scps-and-rcps-for-projects.html#rcps-for-projects)
that denies `sts:AssumeRole` to Temporal. The policy stays in effect after you activate advanced features.

If your organization hasn't activated advanced features, complete these steps so your AWS Organizations administrator
can edit the policy.

:::caution

Upgrading to the Paid Plan and activating advanced features are permanent. Activation removes spend limits from your
AWS accounts.

:::

1. If you're on the Free Plan, [upgrade to the Paid Plan](https://docs.aws.amazon.com/accounts/latest/reference/upgrade-account.html).
2. [Activate advanced features](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html).

Use your AWS Organizations management account to make the policy change.

1. In the AWS Organizations console, open **Resource control policies**. Select
   `ManagedAccountResourceControlPolicy` and choose **Edit policy**.
2. In the `DenyAnyoneOutsideMyOrgAndAWS` statement, add an `aws:PrincipalAccount` key to the
   `StringNotEqualsIfExists` condition. List the Temporal account IDs from the role's trust policy. Leave the rest of
   the policy unchanged.

   ```json
   "StringNotEqualsIfExists": {
     "aws:PrincipalOrgID": "${aws:ResourceOrgID}",
     "aws:PrincipalAccount": [
       "902542641901",
       "160190466495",
       "819232936619",
       "829909441867",
       "354116250941"
     ]
   }
   ```

3. Choose **Save changes**.
4. In the Temporal UI, run **Validate Connection** again.

### Check that the version is set as current {/* #check-version-current */}

The Worker Deployment Version must be set as the current version (or the ramping version) for Tasks to route to it. If you created the
version through the CLI, you need to
[set it as current](/production-deployment/worker-deployments/serverless-workers/aws-lambda#set-current-version).

You can verify the current version with `temporal worker deployment describe`.

### Check whether autoscaling paused Worker starts {/* #check-scale-up-pause */}

If Lambda invocations slow while Tasks are still queued, check the dispatch rate in the Task Queue stats. Run
`temporal worker deployment version compute-config describe` with the Namespace, deployment name, and Build ID to check
the scaling group's `scale_up_dispatch_rate_epsilon` setting. When enabled, it pauses scale-up if the dispatch rate stays flat.
See [Scale-up pauses on AWS Lambda](/serverless-workers/aws-lambda#rate-limited-task-queues).

## Lambda is invoked but Tasks are not completing {/* #lambda-invoked-not-completing */}

If CloudWatch shows Lambda invocations but Workflows are not progressing, the problem is in the Worker's execution
within the Lambda function.

### Check Lambda execution logs {/* #check-execution-logs */}

Check CloudWatch logs for errors during Worker startup. In the AWS Console, go to **CloudWatch > Log groups >
/aws/lambda/your-function-name** and look for recent error messages.

Common errors include:

- **Connection failures**: The Worker cannot reach the Temporal Service. Check the Temporal address in
  `TEMPORAL_ADDRESS` or `temporal.toml`.
  For self-hosted deployments, verify
  [network reachability](/production-deployment/worker-deployments/serverless-workers/aws-lambda/self-hosted-setup#ensure-network-reachability).
- **TLS errors**: The TLS certificate or key is missing, expired, or does not match the Namespace.
- **Authentication errors**: The API key is invalid or does not have access to the Namespace.
- **Secret lookup errors**: Check the secret ID and the Lambda execution role's permissions.
  See [Load credentials from AWS Secrets Manager](/production-deployment/worker-deployments/serverless-workers/aws-lambda#use-aws-secrets-manager).

### Check for Lambda timeout {/* #check-lambda-timeout */}

If the Lambda function reaches its configured timeout before the Worker finishes processing, AWS terminates the
invocation.

The Worker begins graceful shutdown before the Lambda deadline. If Activities take longer than the available execution
window, the Activities are abandoned mid-execution and retried on the next invocation.

For long-running Activities, increase the Lambda timeout and the Worker's shutdown buffer together. See
[Tuning for long-running Activities](/serverless-workers/aws-lambda#tuning-for-long-running-activities) for guidance on how these
values relate.

### Check that the deployment name and build ID match {/* #check-deployment-match */}

If CloudWatch shows rapid, repeated invocations with no Workflow progress, the deployment name or build ID in the Worker
code may not match the Worker Deployment Version configuration.

The deployment name and build ID in your Lambda function code must exactly match the values you used when creating the
Worker Deployment Version. Compare the values in your code against the WCI Workflow ID
(`temporal-sys-worker-controller-instance:<deployment-name>:<build-id>`) and the output of
`temporal worker deployment describe`.

A mismatch causes an invocation loop: the WCI invokes the Lambda, the Worker starts and polls with a different
deployment version than the WCI expects, the Task is not processed, and the WCI invokes the Lambda again.

To fix the loop, update the deployment name and build ID in the Worker code to match the Worker Deployment Version, then
redeploy the Lambda function.

## Check for AWS-side issues {/* #check-aws-issues */}

If the checks above all pass, the cause may be in Lambda rather than in your configuration.
Rule out a provider-side cause:

- [AWS Health Dashboard service history](https://health.aws.amazon.com/health/status) reports active incidents by
  service and region.
- [Your account health events](https://health.aws.amazon.com/health/home) reports events scoped to your own resources,
  such as approaching service quotas.

If an incident explains what you are seeing, the fix is usually to wait it out or move to another region. Temporal
addresses a function by ARN, which includes the region, so changing region means deploying a new function and updating
the [compute configuration](/production-deployment/worker-deployments/serverless-workers/aws-lambda#create-worker-deployment-version)
on the Worker Deployment Version.
