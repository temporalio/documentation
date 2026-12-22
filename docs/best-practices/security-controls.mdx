---
id: security-controls
title: Security controls for Temporal Cloud
sidebar_label: Security controls for Cloud
description: Secure a Temporal Cloud account with SSO, least-privilege roles, mTLS, private connectivity, client-side encryption, and High Availability.
toc_max_heading_level: 4
tags:
  - Best Practices
  - Security
  - Temporal Cloud
---

Temporal Cloud provides the capabilities of self-hosted Temporal as a managed service; it does not manage your applications or workers. Applications and services written using Temporal SDKs still run in your compute environment, and you have full control over how you secure your applications and services.

These best practices ensure your Temporal Cloud environment adheres to the security guidelines recommended by our team. You can also learn more about our security practices, compliance posture, and subscribe for vulnerability (CVE) updates at https://trust.temporal.io/. 

If you have questions, contact our security team at security@temporal.io.

:::tip 

**Stay updated on Temporal security advisories:** 
Subscribe to Temporal’s security updates on the [Temporal Trust Portal](https://trust.temporal.io/) so you are aware of any patches or CVEs. While Temporal Cloud server-side updates are handled by the vendor, your Temporal SDKs (in application code) should be kept up-to-date.

:::

## Identity and access management

Strong identity management in Temporal Cloud is crucial for ensuring secure access for your Temporal account. It’s critical that only authorized users and services can access your Temporal Cloud account and that each has the minimum necessary permissions needed for their role. 

### Enable [SAML single sign-on](/cloud/manage-access/saml) (SSO) for user access

Integrate Temporal Cloud with your organization's identity provider via SAML 2.0 for centralized authentication. SSO allows you to enforce your corporate login policies (such as MFA and password complexity). When you configure SAML with Temporal Cloud, you can disable social logins (that is, Microsoft, Google) by opening a support ticket. 

### Use least-privilege roles for Temporal Cloud users

Temporal Cloud provides [preconfigured account-level roles](/cloud/manage-access/users) (Account Owner, Finance Admin, Global Admin, Developer, Read-Only) and Namespace-level permissions. Assign users the lowest level of access they need. For example, give developers access only to the Namespaces they work on, and use read-only roles for auditors or reviewers. Regularly review user roles and remove or downgrade accounts that are no longer needed

If you group Namespaces into [Projects](/cloud/projects), assign [Project roles](/cloud/projects#project-roles) to give a team access only to its own Project's Namespaces. Use [Project-scoped Service Accounts](/cloud/manage-access/service-accounts#project-scoped-service-accounts) for automation that only needs access to one Project.

### Use SCIM or automated user provisioning

When applicable, use [SCIM](/cloud/manage-access/scim) or the Temporal Cloud user management API to automate adding and removing user accounts. This ensures timely removal of access when people change roles or leave the organization.

### Use Service Accounts for automation

For non-human access (CI/CD pipelines, backend services), use [Temporal Cloud Service Accounts](/cloud/manage-access/service-accounts) instead of shared user logins. Service Accounts are machine identities that can be granted specific permissions without ties to an individual. Create separate Service Accounts with unique API keys for different applications or microservices, and apply least privilege to each (for example, a service account that only has access to one Namespace).

### Restrict Cloud UI session lifetimes

Strict UI Session Mode is an optional account-level setting for organizations that require shorter sessions for users
authenticated through [SAML single sign-on (SSO)](/cloud/manage-access/saml).

When enabled, Strict UI Session Mode:

- Signs users out after 15 minutes of inactivity, instead of 12 hours.
- Limits the maximum session duration to 12 hours, instead of 7 days, even if the user remains active.

When either limit is reached, the user must start a new Cloud UI session through the account's SAML identity provider.
Whether the identity provider prompts the user to enter credentials or complete MFA depends on the identity provider's
own session policy.

These predictable session limits can help organizations enforce internal security policies and complete security and
compliance reviews. Enabling Strict UI Session Mode does not by itself guarantee compliance with a particular standard
or regulation.

#### Prerequisites

Before enabling Strict UI Session Mode, [SAML SSO](/cloud/manage-access/saml) must be configured and active for the
account.

Strict UI Session Mode applies only to Cloud UI sessions authenticated through SAML. It does not affect other
authenticated interactions with Temporal, including:

- Users who sign in through Google, Microsoft, or email and password
- Workers or SDK clients
- API Keys or Service Accounts
- Temporal CLI sessions
- mTLS connections

#### Enable strict UI session mode

[Create a support ticket](/evaluate/cloud/support#support-ticket) and provide your
[Temporal Cloud Account Id](/cloud/namespaces#temporal-cloud-account-id). Ask Dev Success to enable Strict UI Session
Mode for the account.

Strict UI Session Mode applies to the entire account. It cannot be configured for individual users, groups, or roles.
The 15-minute inactivity limit and 12-hour maximum session duration are fixed.

The setting applies when a user starts a new session. Users with an active session must sign out and start a new session
before the shorter limits take effect.

#### Understand how inactivity is measured

Only Cloud UI activity that sends a request to Temporal Cloud resets the inactivity timer (for example create a Namespace). Mouse movement, scrolling, or reading information that has already loaded does not reset the timer. 

The Cloud UI does not display a warning or countdown before the session expires. The 12-hour maximum applies regardless of activity.

To disable Strict UI Session Mode, [create a support ticket](/evaluate/cloud/support#support-ticket). Active sessions retain the
shorter limits until users sign out and start new sessions.

## Secure application authentication and API access

Clients interact with the Temporal Service to initiate and manage Workflows, while Workers execute the business logic defined in Workflows and Activities in your own environment. 

A crucial aspect of strengthening your usage involves securing these interactions. Temporal Cloud offers two authentication methods for your applications: mutual TLS certificates and API keys.

### Use mutual TLS (mTLS) for comprehensive security

Temporal Cloud secures its gRPC endpoint per Namespace via mutual TLS. This means you provide a Certificate Authority (CA) certificate for your Namespace, and all your Temporal clients/workers must present client certificates signed by that CA. 

We recommend you enable mTLS for strong identity assurance of clients; it ensures only systems holding a valid certificate (issued by your trusted CA) can connect. Generate a private key and CA certificate (or use your enterprise CA) and upload the CA to Temporal Cloud. Do not share these certificates and associated keys beyond the authorized services.

### Proactively manage and rotate certificates

Track the expiration dates of your client and [Certificate Authority certificates](/cloud/certificates). Temporal Cloud trusts the uploaded CA; if it expires, all client authorizations will fail. Establish and automate a certificate rotation schedule (for example, rotate client certificates quarterly and CA certificates annually, well before expiry). Temporal supports uploading a new CA certificate alongside the old one, so rotation doesn't interrupt client connections. Always test new certificates in a staging environment if possible.

### Handle API keys with strict care

Temporal Cloud API keys are an alternative to mTLS for authentication of SDKs, CLI, and automation. If you opt for API keys, handle them with strict care by enacting the following practices: 
- Keep them secret: store in a secrets manager, never in code or Git.
- Rotate at least every 90 days: Temporal lets you create a new key, swap it in, then delete the old one.
- One key per service/person: no sharing or reuse.
- Monitor usage & revoke on anomalies: feed Temporal audit logs to SIEM.
- Optional: Admins can disable all user API keys if your policy is “mTLS only.”

## Network configuration and isolation

Although Temporal Cloud is a SaaS offering, you retain control over its networking configurations, allowing for tailored security measures. By minimizing public internet exposure and segmenting Temporal workflows into suitable network zones, you can significantly bolster security and reduce potential vulnerabilities. This approach ensures that your workflows are isolated and protected within your defined network boundaries, even while using a cloud-based service.

### Use private connectivity

Temporal Cloud supports private connectivity options such as [AWS PrivateLink](/cloud/connectivity/aws-connectivity) and [Google Cloud Private Service Connect](/cloud/connectivity/gcp-connectivity). If your infrastructure is in AWS or GCP, configure a PrivateLink/PSC endpoint for Temporal Cloud. This allows your workers and applications to reach Temporal Cloud over a private network path, avoiding traversal of the public internet. Private connectivity reduces the surface for man-in-the-middle attacks and can meet stringent network security policies.

### Separate environments by Namespace

Use [Temporal Namespaces](/best-practices/managing-namespace#naming-conventions) to isolate workflows for different environments or teams (for example, development, staging, production). Each Namespace is logically segregated and cannot interact with others by default, providing a security boundary. 

Ensure that your production Namespace uses stricter network controls (for example, only accessible from the prod network) and that credentials for it are separate from non-prod Namespaces. This limits the impact of any compromise in a lower environment, and as workflow data is only visible to users with access to that Namespace, separating environments by Namespace also enforces data-visibility boundaries.

To manage access to environments as a group, place production and non-production Namespaces in separate [Projects](/cloud/projects). A role on the non-production Project then grants no access to production Namespaces.

## Data protection and encryption

Temporal's data encryption capabilities ensure the security and confidentiality of your Workflows and provide protection without compromising performance. Protecting the data that you send to and store in Temporal Cloud is a joint responsibility. Temporal Cloud already encrypts all data at rest on the server side, but you can add additional layers of encryption and control. 

### Enable client-side encryption for Workflow data

Temporal provides an optional [data conversion framework](/dataconversion) (Data Converter) and Payload Codec interface that you can use to encrypt data before it reaches Temporal Cloud. You implement, deploy, and operate the codec and manage encryption keys. Because encryption keys stay under your control, you are responsible for key generation, secure storage, rotation, and versioning. Implementing this involves developing a custom Payload Codec in your Temporal SDK and optionally (if you need to inspect decrypted payloads in the Web UI or CLI) deploying a dedicated Codec Server.

Alternatively, [Temporal Proxy](/production-deployment/temporal-proxy) encrypts payloads in your environment before
forwarding them to Temporal Cloud, without changing Worker or Client code. See
[Encrypt payloads](/production-deployment/temporal-proxy/encrypt-payloads) for the encryption design, configuration, and
coverage limits.

### Encode Workflow failure details with a Failure Converter

Temporal’s default behavior copies error messages and call stacks as plain text, and this text is directly accessible in the Message field of Workflow Executions.

If your failure messages and stack traces contain sensitive information, it is recommended that you configure the [Failure Converter](/failure-converter) to encrypt the error information. This would encrypt the `message` and `stack_trace` fields in the payloads.

### Use Namespace data retention policies

Temporal Cloud Namespace has a [Retention Period](/temporal-service/temporal-server#retention-period) setting (1 to 90 days) for closed Executions, such as closed Workflow Executions. Set an appropriate retention period to balance operational needs with security. With a shorter retention period, Temporal Cloud purges Event History and payloads for closed Executions sooner, so less sensitive data is stored in the cloud at any time. Document your retention choices to align with your company’s data retention policies and regulatory requirements. For retention periods over 90 days, [export](/cloud/export) closed Workflow Executions and Standalone Activity Executions to your own S3 bucket, GCS bucket, or Azure Blob Storage container.

## Availability and disaster recovery

Temporal Cloud’s platform is engineered for fault-tolerance out of the box, but you determine which Namespaces merit the very highest availability guarantees. Use the table below to decide when to turn on different High Availability models and how to operationalize them.

| Namespace scope | Use Case | Recovery Time Objective (RTO) | Recovery Point Objective (RPO) |
|-----------------|----------|--------------------------------|--------------------------------|
| **Single-Region** | **If your application is built for one region and does not have stringent high-availability or disaster recovery requirements.** | ≤ 8 hours | ≤ 8 hours |
| **Same-Region Replication** | **If you want higher availability but your application is designed for a single region or if cross region latency doesn’t meet SLAs for application** | ≤ 20 minutes | Near-zero (≈ seconds) |
| **Multi-Region Replication** | **If a disruption of your workflow will cause loss of revenue, poor end-user experience, or issues with regulatory compliance.** | ≤ 20 minutes | Near-zero (≈ seconds) |
| **Multi-Cloud Replication** | **If you need the highest level of disaster tolerance, protecting against outages of an entire cloud provider (for example, AWS or GCP)** | ≤ 20 minutes | Near-zero (≈ seconds) |

For the contractual availability commitment for each deployment type, see the [Temporal Cloud SLA](https://temporal.io/sla).

### Identify availability-sensitive Namespaces

Run a business-impact analysis to flag workflows where a regional outage would cause significant customer, revenue, or safety impact. Identify Namespaces that are availability-sensitive where a regional outage may have outsized business impacts such as revenue loss, poor customer experience, or inability to meet legal obligations.

### Enable High Availability for business-critical use cases

For many organizations, ensuring High Availability (HA) is required because of strict uptime requirements, compliance, and regulatory needs. 

For these critical use cases, enable High Availability features for specific namespaces for a [higher contractual SLA](https://temporal.io/sla). When choosing between [same-region, multi-region, and multi-cloud replication](/cloud/high-availability), it is recommended to use multi-region/multi-cloud replication to distribute your dependencies across regions. Using physically separated regions improves the fault tolerance of your application.

By default, Temporal Cloud provides a [contractual SLA](https://temporal.io/sla) against service errors for all namespaces. 

Note: [enabling HA features for namespaces will 2x the consumption cost.](/cloud/pricing#high-availability-features)
