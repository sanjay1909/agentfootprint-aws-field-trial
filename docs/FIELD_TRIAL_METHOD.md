# AWS Offline-to-Cloud Field-Trial Method

This repository applies the evidence method learned from the GCP adapter trial.

## Evidence classes

### Offline contract evidence

Can run without an AWS account:

- Public API construction and type checking.
- Real AWS SDK module/command availability.
- Command input mapping through injected SDK modules or clients.
- Session and memory contract behavior through deterministic doubles.
- Multi-tenant identifier injectivity and isolation.
- Fail-closed behavior for unreadable or ambiguous ownership.
- Secret-safe error messages.
- Local AgentCore HTTP runtime behavior.
- Bedrock Converse and embedding response translation.

### Live AWS evidence

Must wait for a dedicated account and isolated resources:

- IAM and workload identity behavior.
- AgentCore Memory durability and consistency.
- Concurrent session ownership through the real service.
- Bedrock model access, tool use, streaming, token usage, and regional model availability.
- Managed resource limits, throttling, retention, and billing.
- CloudWatch/X-Ray delivery.
- Control-plane creation and complete cleanup.

## Status vocabulary

- `local-pass`: executable offline contract evidence passed.
- `local-fail`: executable offline contract evidence failed.
- `declared`: a documented provider ceiling, not a defect.
- `live-required`: no honest local substitute exists.
- `live-pass`: the published package passed against AWS.
- `field-corrected`: a live defect was repaired and the repaired release passed live.

No `local-pass` may be restated as `live-pass`.

## Security posture

- Only synthetic principals, tenants, sessions, and memory values.
- No credentials in fixtures, reports, snapshots, or command logs.
- AWS exception messages are treated as secret-bearing unless sanitized.
- Cross-tenant failures are reported privately before public reproduction details.
- Every live run must name and delete every billable resource it created.

## Required live-trial record

When the AWS account is ready, record:

- `agentfootprint` package version and integrity.
- Node and AWS SDK versions.
- Region and service resource identifiers, redacted where appropriate.
- IAM role/policy boundary used by the trial.
- Formatted conformance output.
- Declared limitations.
- Unexpected failures with private/public classification.
- Resource cleanup commands and final zero-resource verification.
