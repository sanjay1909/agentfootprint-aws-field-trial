# AWS offline trial report

Date: 2026-08-15

Repository: `agentfootprint-aws-local-trial`

Cloud access: none
Result: **local-pass**

## Versions

- `agentfootprint`: `9.46.2`
- `footprintjs`: `9.15.0`
- AWS SDK packages: `3.1111.0`
- Node requirement: `>=20`
- TypeScript used: `5.9.3`
- Vitest used: `4.1.10`

The lockfile records the full dependency graph.

## Executed result

```text
TypeScript: passed
Test files: 7 passed
Tests:      28 passed
Failures:   0
```

The local AgentCore session-storage adapter also ran the library's complete current session lifecycle battery:

```text
SessionLifecycle conformance — agentCoreSessions(session-storage)-offline:
6 passed, 0 declared, 10 n/a, 0 FAILED
```

The ten `n/a` results are honest feature detection: file-mode AgentCore sessions do not expose the optional `forget`, `ownerOf`, or `listByUser` members. The retention case applies and passed.

## What passed

### SDK reality

- Seven AWS SDK packages were installed directly.
- Eleven active adapter surfaces constructed every command named by the library: 31 command claims in total.
- The retired AgentCore policy surface was verified to dispatch nothing and fail fast.
- The three S3 modeled exception names used to distinguish a missing object from a missing bucket are real SDK exports.

### Bedrock

- The LLM adapter constructed the real `ConverseCommand`.
- System prompt, messages, dynamic tool description, forced tool choice, model, temperature, and token limit landed in the expected fields.
- Bedrock token usage, stop reason, request id, and text were normalized back to the library port.
- The embedder constructed the real `InvokeModelCommand`, sent a Titan-shaped JSON body, and returned the expected vector length.

### AgentCore identity

- A caller JWT selected `GetWorkloadAccessTokenForJWT` before resource token vending.
- The exchanged workload token won over a configured static workload token.
- A tenant-aware `userIdFor` mapping reached the by-user-id exchange.
- A malformed exchange response refused without printing the caller JWT or a secret value returned by the fake service.

### AgentCore code interpreter

- The adapter constructed the real Start, Invoke, and Stop command classes in order.
- Invoke read the result from the SDK event stream, not from a nonexistent body.
- A modeled `accessDeniedException` on the stream raised an error instead of becoming an empty successful result.
- The `9.46.2` shared isolation-key encoder kept marker-shifting identities and absent-versus-literal identity fields separate.
- The observable session-key hash exposed a stable join value without exposing tenant or principal text.

### AgentCore sessions

- Local file mode passed every applicable lifecycle law, including unreadable-not-absent, awkward ids, and retention.
- Memory mode wrote envelopes as JSON text inside `CreateEventCommand` and hydrated them through `ListEventsCommand`.
- No AWS credentials or network connection were used.

### AgentCore memory

- Two identity tuples whose old slash-joined forms could collide produced different AgentCore actor ids and could not cross-read.
- Put, get, delete, and text retrieval were mapped through real AWS command constructors.
- Stored events used JSON text rather than a host-language object rendering.
- The store declared its capability honestly: `supportsVectorSearch=false`, `ranksBy='server-text'`.

## Findings

No product defect was found by this offline run.

One test-authoring detail is worth preserving: AgentFootprint's internal `_sdk` seams type command constructors broadly, while the real AWS SDK constructors require operation-specific inputs. Consumer tests must cast the real constructor at that internal seam. The objects constructed and inspected at runtime remain the real AWS command classes; this is not a production API or runtime mismatch.

## What remains unproven

This report is not a cloud validation. It does not establish:

- IAM correctness or workload identity behavior;
- Bedrock/AgentCore availability in a chosen region;
- managed consistency, durability, expiry, throttling, or billing;
- real extraction and semantic retrieval quality;
- CloudWatch/X-Ray delivery;
- S3 and S3 Vectors behavior;
- resource creation or cleanup.

Those items remain `live-required`. Follow [LIVE_AWS_GATE.md](LIVE_AWS_GATE.md) after a disposable AWS account and cleanup owner are available.
