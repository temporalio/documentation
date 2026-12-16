---
id: codec-server
title: Codec Server
description:
  A Codec Server is an HTTP server that provides remote encoding and decoding for Temporal Payloads, enabling the Web UI
  and CLI to display decoded data without exposing encryption keys to the Temporal Service.
slug: /codec-server
toc_max_heading_level: 4
tags:
  - Concepts
  - Encryption
  - Data Converters
  - Security
---

import { CaptionedImage } from '@site/src/components';

A Codec Server is an HTTP/HTTPS server that you host and operate. It runs your [Payload Codec](/payload-codec) logic to
encode and decode [Payloads](/dataconversion#payload) on behalf of the Temporal CLI and Web UI. The Codec Server is
independent of the Temporal Service. Encryption keys and codec logic remain in your environment.

For setup instructions, see [Codec Server setup](/production-deployment/data-encryption#codec-server-setup).

## Why use a Codec Server

When you apply a custom [Payload Codec](/payload-codec) for encryption or compression, data stored in the Temporal
Service is encoded. The Temporal Service never has access to your encryption keys, so it cannot decode this data.
Without a Codec Server, the Web UI and CLI display raw encoded payloads.

A Codec Server solves this by giving the Web UI and CLI a way to decode payloads on demand, without exposing keys to the
Temporal Service. Common reasons to run a Codec Server include:

- **Debugging Workflows.** View decoded Workflow inputs, outputs, and Event History in the Web UI instead of reading
  base64-encoded or encrypted blobs.
- **Operating from the CLI.** Use commands like `temporal workflow show` and `temporal workflow execute` with readable
  data, even when payloads are encrypted at rest.
- **Encoding inputs from the UI and CLI.** When you start or signal a Workflow from the Web UI or CLI, the Codec Server
  can encode the input before it reaches the Temporal Service, so the Temporal Service never sees plaintext (the input
  still travels from your browser or CLI to the Codec Server, which is why HTTPS matters in any non-loopback
  deployment).
- **Compliance and access control.** Because the Codec Server runs in your environment, you control who can decode
  payloads and under what conditions. You can layer authorization on top of the decode endpoint to restrict access per
  user or per Namespace.

## How a Codec Server works

A Codec Server follows the Temporal
[Codec Server Protocol](https://github.com/temporalio/samples-go/tree/main/codec-server#codec-server-protocol). It
exposes two HTTP POST endpoints:

- **`/encode`** accepts plaintext payloads and returns encoded payloads. Used for sending payloads.
- **`/decode`** accepts encoded payloads and returns decoded payloads. Used for retrieving payloads.

Both endpoints receive and respond with a JSON body containing a `payloads` array of [Payload](/dataconversion#payload)
objects. The Codec Server passes each payload through your [Payload Codec](/payload-codec), which applies the same
encoding or decoding logic that your Workers use.

<CaptionedImage
  src="/diagrams/codec-server.svg"
  srcDark="/diagrams/codec-server-dark.svg"
  width="100%"
  title="Codec Server"
/>

When the Web UI or CLI needs to display decoded data, it sends the encoded payloads to your Codec Server's `/decode`
endpoint. The Codec Server decodes the payloads and returns them to the client. The Temporal Service never sees the
decoded data.

The `/encode` endpoint works in the other direction. When you start a Workflow or send a Signal from the Web UI or CLI,
the input is sent to the Codec Server's `/encode` endpoint first, so data reaches the Temporal Service in its encoded
form.

Your Codec Server should use the same Payload Codec implementation as your Workers to ensure consistent encoding and
decoding.

## Codec Server with External Storage {/* #external-storage */}

When your Workers and Clients use [External Storage](/external-storage), your storage drivers replace some payloads in
the Event History with small references that point to data in an external store like Amazon S3. The Temporal Service and
the Web UI only see these references, not the actual payload data. This is further complicated by setups where you run
Codecs in proxy that encode payloads after the Data Converter has returned on the Worker. Your Codec Server must be able
to handle downloading and decoding in the correct order for you to be able to view the Workflow data in the UI or CLI.

To support External Storage, create a handler using `NewPayloadHTTPHandler` with `PayloadHTTPHandlerOptions`. The options
accept your storage drivers, your pre-storage codecs (the Payload Codecs configured in your Worker's Data Converter),
and any post-storage codecs (codecs applied by a proxy after external storage). The handler applies them in the correct
order across all endpoints automatically. When you configure the handler with storage drivers, the existing endpoints
become storage-aware and a new `/download` endpoint becomes available:

:::caution

`NewPayloadHTTPHandler` runs the full encode-store-encode and decode-retrieve-decode pipeline. Do not use it as a target
for a remote Data Converter or remote codec on your Workers. For remote codecs, use `NewPayloadCodecHTTPHandler`
separately. If you need both, set up `NewPayloadHTTPHandler` for the Web UI and CLI alongside
`NewPayloadCodecHTTPHandler` for your Workers, and configure both with the same codecs.

:::

- **`/download`** retrieves the actual payload data from external storage and decodes it through the Payload Codec. This
  endpoint is used internally by `/decode` when it encounters storage references, but you can also call it directly from the Web UI 
  to retrieve the decoded payload. The Temporal Web UI uses this endpoint when you click to view the full payload for a
  storage reference.
- **`/decode`** still decodes encoded payloads, but also handles storage references. By default, `/decode` uses the
  download logic internally to retrieve and decode any storage references in the request alongside regular payloads.
  With the `?preserveStorageRefs=true` query parameter, `/decode` skips retrieval and returns storage references as-is.
- **`/encode`** applies the Payload Codec, then uploads payloads that exceed the size threshold to external storage and
  replaces them with reference tokens.

<CaptionedImage
  src="/diagrams/codec-server-with-external-storage.svg"
  srcDark="/diagrams/codec-server-with-external-storage-dark.svg"
  width="100%"
  title="Codec Server with External Storage"
/>

The following example walks through how all three endpoints work together:

1. A user starts a Workflow from the CLI with a plaintext input. The CLI sends the input to the Codec Server's `/encode`
   endpoint.
2. The Codec Server encodes the payload through the Payload Codec. The encoded payload exceeds the storage threshold,
   so the Codec Server uploads it to external storage and returns a small reference token.
3. The CLI sends the reference token to the Temporal Service, which stores it in the Event History.
4. Later, a user views the Workflow in the Web UI. The Web UI retrieves the Event History from the Temporal Service and
   sends the payloads to the Codec Server's `/decode` endpoint with the `?preserveStorageRefs=true` query parameter.
5. The Codec Server decodes any non-reference payloads through the Payload Codec, but returns storage references as-is.
   The Web UI displays the reference metadata, indicating the payload is stored externally.
6. The user clicks to view the full payload. The Web UI sends the storage reference to the `/download` endpoint.
7. The Codec Server retrieves the encoded payload from external storage, decodes it through the Payload Codec, and
   returns the plaintext result to the Web UI.

## Codec Server versus Payload Codec {/* #codec-server-vs-payload-codec */}

A Codec Server runs a [Payload Codec](/payload-codec) internally, so the two are directly connected. The difference is
where the codec logic runs and who calls it.

|                                   | Payload Codec                                                                                       | Codec Server                                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Purpose**                       | Encodes and decodes Payloads. Applies encryption, compression, or other byte-level transformations. | Hosts a Payload Codec as an HTTP service so the Web UI and CLI can encode and decode Payloads remotely. |
| **Runs where**                    | In-process, inside your Workers and Clients. Also runs inside the Codec Server.                     | As a standalone HTTP service in your environment, with a Payload Codec inside it.                       |
| **Called by**                     | The Temporal SDK, automatically on every serialization and deserialization.                         | The Web UI and CLI, over HTTP, when a user views or submits Payload data.                               |
| **Has access to encryption keys** | Yes. Keys are available in the Worker or Client process.                                            | Yes. Must be configured with the same keys the Payload Codec uses.                                      |

You implement the transformation logic once in a Payload Codec, then host that logic in a Codec Server so the Web UI and
CLI can use it remotely.

## Securing a Codec Server

Because a Codec Server can decode sensitive data, treat it with the same trust as a Worker. Anyone who can call it has
effective decrypt access. Use HTTPS for any deployment that is not strictly loopback (`localhost`).

### Network-level restrictions

Restrict network access to the Codec Server. The Web UI can communicate with a Codec Server that is only accessible on
`localhost`, so running the Codec Server locally is a viable security pattern. For team access, place the Codec Server
behind a VPN.

### Authentication

When the Codec Server is accessible beyond `localhost`, authenticate requests to verify the identity of the caller. The
Web UI supports two approaches:

**Include cross-origin credentials (recommended).** Enable **Include cross-origin credentials** in the Web UI Codec
Server settings. The browser sends cookies scoped to the Codec Server's domain with each request. Your Codec Server must
have its own authentication mechanism (its own login page and session cookies), so the user must have independently
authenticated with the Codec Server. This is the recommended approach because the Codec Server maintains its own auth
boundary, separate from the Temporal UI. The [codec-cors-credentials sample](https://github.com/temporal-sa/codec-cors-credentials)
shows this approach.

Because the Web UI and the Codec Server are on different domains, the browser treats the Codec Server's session cookie
as a third-party cookie. Safari and Firefox block or partition third-party cookies by default, so this approach is most
reliable in Chrome and Edge. Test it in the browsers your team uses.

**Pass access token.** Enable **Pass access token** in the Web UI Codec Server settings. The Web UI includes an access
token in the `Authorization` header of each request. On Temporal Cloud, this is a codec-scoped token, not the JWT the
user used to log into the Temporal UI. Your Codec Server validates the token signature against the OpenID Connect
(OIDC) provider's JSON Web Key Set (JWKS) endpoint. On Temporal Cloud, verify against the
[Temporal Cloud JWKS endpoint](https://login.tmprl.cloud/.well-known/jwks.json). On a self-hosted Temporal Service, the
token comes from whatever auth provider you have [configured for the Web UI](/references/web-ui-configuration#auth).
This approach requires less setup, but your Codec Server relies on the Temporal Web UI's identity provider instead of
your own.

On Temporal Cloud, the token the Web UI sends to your Codec Server carries the `temporal:codec` scope, and Temporal Cloud
APIs reject tokens with that scope. Its signing keys and `aud` claim are the same as other Temporal Cloud user tokens.
The token also includes these claims:

- `https://saas-api.tmprl.cloud/user/email`: the email address of the user requesting the Payloads.
- `https://saas-api.tmprl.cloud/context/accountID`: the user's Temporal Cloud account ID. Check it to confirm the user
  belongs to your account.

The Temporal CLI's `--codec-auth` option sends whatever value you pass it in the `Authorization` header. Don't pass a
token that can call Temporal Cloud APIs to a Codec Server you don't control.

:::note

If you have a step in your process for token validation to ensure access isn't granted to the wrong token, you can validate the `audience` claim with:

```bash
"aud": [
  "https://saas-api.tmprl.cloud"
]
```

:::

### Namespace-level authorization

Authentication identifies the caller, but does not confirm the caller is authorized to decode payloads for a specific
Namespace. Each request from the Web UI includes an `X-Namespace` header identifying the Namespace. To enforce
Namespace-level access control, your Codec Server must enforce an additional check on whether the authenticated user has
permissions for the requested Namespace. This applies regardless of which authentication approach you use.

The Temporal Cloud token doesn't include Namespace permissions. To reuse the access you've granted in Temporal Cloud,
look up the user's Namespace access with the [Cloud Ops API](/ops).

If your Codec Server runs the lookup with a Service Account that isn't an Account Admin, the lookup can fail. By default,
only Account Owners and Account Admins can read other users' roles and Group memberships through the Cloud Ops API.

:::caution Allow non-admin identities to read users' access

Temporal Cloud has an account-level setting that lets identities without Account Admin privileges read other users'
role assignments and Group memberships. Use it only when a non-admin identity needs that information, for example a
Service Account that your Codec Server or an identity governance tool uses to check a user's access.

To turn it on, [contact Temporal Support](/evaluate/cloud/support#support-ticket). The setting isn't self-service.

Before you ask for it, consider these trade-offs:

- After it's on, any identity that can call GetUser or GetUsers can read every user's access. That
  includes Account Read, Developer, Finance Admin, and Custom Roles that grant those permissions.
  You can't limit it to one Service Account.
- Access fields show who holds elevated roles. An attacker with one compromised identity that has
  those permissions can find which users hold Global Admin.
- GetUser returns role assignments, not an authorization decision. Your Codec Server must derive
  Namespace access from those assignments. A mistake can allow decoding that Temporal Cloud would
  deny.
Grant the identity only the permissions it needs, protect its credentials, and review who can read
users in the account.

Grant the identity that reads this information only the permissions it needs, protect its credentials, and review who
holds read access to your account.

:::

### Key management

You may also need [key management infrastructure](/key-management) to share encryption keys between your Workers and the
Codec Server.

## SDK Codec Server samples

Most Temporal SDKs provide example Codec Server implementations:

- [Go](https://github.com/temporalio/samples-go/tree/main/codec-server)
- [Java](https://github.com/temporalio/sdk-java/tree/main/temporal-remote-data-encoder)
- [Python](https://github.com/temporalio/samples-python/blob/main/encryption/codec_server.py) | [Python with External Storage](https://github.com/temporalio/samples-python/tree/main/external_storage)
- [TypeScript](https://github.com/temporalio/samples-typescript/blob/main/encryption/src/codec-server.ts)
- [.NET](https://github.com/temporalio/samples-dotnet/blob/main/src/Encryption/CodecServer/Program.cs)
- [Ruby](https://github.com/temporalio/samples-ruby/blob/main/encryption/codec_server.rb)
