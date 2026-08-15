# AgentFootprint AWS local trial

This is a standalone **consumer repository** for testing AgentFootprint's AWS adapters. It does not patch the library and it does not need an AWS account for its default test suite.

The current evidence pin is `agentfootprint@9.46.2` with AWS SDK `3.1111.0`.

The local phase uses the real AWS SDK packages and their real command constructors, but replaces the network clients with deterministic in-memory clients. That proves the library reaches the SDK operations it documents, sends the expected wire fields, preserves session and memory isolation, and refuses unsafe identity downgrades. It does **not** claim that IAM, a region, an AgentCore resource, or a Bedrock model is configured correctly in a real account.

## Evidence planes

| Plane | Local evidence now | Deferred live evidence |
| --- | --- | --- |
| Bedrock model | `ConverseCommand` and `InvokeModelCommand` construction, request/response mapping | model access, region support, throttling, billing |
| AgentCore identity | JWT exchange ordering, user scoping, secret-safe refusal | workload setup, OAuth provider, consent, IAM |
| AgentCore sessions | file-mode conformance and memory-mode SDK mapping | managed persistence, restart/resume, service expiry |
| AgentCore memory | identity encoding, isolation, event round-trip, retrieval mapping | extraction latency, retrieval quality, resource policy |

## Run locally

```bash
npm install
npm run check
```

No AWS credentials should be present or required. If the local suite tries to resolve credentials or open a network connection, treat that as a test-harness defect.

## What a green local run means

- The published AgentFootprint package can be consumed through its public subpaths.
- The installed AWS SDK exports the command classes the adapters call.
- The adapter-to-command mapping and important input fields match the executable SDK surface.
- Deterministic lifecycle and isolation laws pass against local substitutes.

It does not move a cloud adapter up the field-evidence ladder. Only the live gate in [docs/LIVE_AWS_GATE.md](docs/LIVE_AWS_GATE.md) can do that.

## Method

The evidence rules and status language are in [docs/FIELD_TRIAL_METHOD.md](docs/FIELD_TRIAL_METHOD.md). They were extracted from the GCP Agent Engine audit so AWS is tested with the same standard instead of receiving a provider-specific pass.

The complete provider inventory is in [docs/AWS_ADAPTER_INVENTORY.md](docs/AWS_ADAPTER_INVENTORY.md), and the latest executable result is in [docs/OFFLINE_REPORT.md](docs/OFFLINE_REPORT.md).

Future account and resource setup is deliberately separated under [infra/README.md](infra/README.md). It records ownership, cost, permissions, and cleanup before provisioning without pretending an unverified AWS control-plane template is ready.
