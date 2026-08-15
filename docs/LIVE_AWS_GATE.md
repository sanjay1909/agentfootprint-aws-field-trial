# Deferred live AWS gate

Run this only after the AWS account, credentials, region, disposable resources, and cleanup ownership are agreed. The local suite deliberately cannot answer these questions.

## Required setup

- A disposable AWS account or sandbox with a named owner.
- A fixed region and an explicit list of supported Bedrock/AgentCore services there.
- Least-privilege execution identity; do not use root credentials.
- A cost ceiling and a resource-name prefix unique to the trial.
- AgentCore Memory resource and workload identity, if those planes are in scope.
- A Bedrock model with access enabled.
- A cleanup owner and deadline.

## Live cases

1. Bedrock Converse: one text completion and one tool-call round trip.
2. Bedrock embedder: one Titan or Cohere request with the returned vector length checked.
3. AgentCore identity: user-JWT exchange, per-user separation, authorization-required branch, and redacted failure telemetry.
4. AgentCore sessions: run the shipped `runSessionLifecycleConformance` battery against the managed memory mode with unique test ids.
5. AgentCore memory: two tenants with punctuation-heavy ids; put, list, delete, and retrieve without cross-read.
6. Restart/resume: destroy the local adapter process, recreate it, and hydrate from the managed service.
7. Access denial: remove one required permission and verify the adapter refuses by operation without exposing a token.
8. Region/resource mismatch: point at the wrong region or resource once and capture the exact diagnostic.
9. S3 artifacts: put/get/stream/head/list/delete, metadata-ticket limits, and missing-key versus missing-bucket diagnostics.
10. S3 Vectors: index preflight, dimension mismatch refusal, put/query/get/list/delete, pagination, and scope filters.
11. Legacy Bedrock Agent Memory: read and delete against a disposable legacy memory resource, if the service is still in ecosystem scope.
12. CloudWatch Logs: log-stream creation, concurrent first writes, event delivery, throttling, and redaction.
13. X-Ray: segment delivery, rejected-segment reporting, size limits, and correlation fields.
14. Cleanup: delete every trial-created event/resource and record what is provider-owned or retention-owned.

## Evidence record

For each case record:

- package and AWS SDK versions;
- UTC timestamp and AWS region;
- resource type and redacted resource id;
- command name and redacted input shape;
- expected and observed result;
- cleanup action and result;
- classification: passed, failed, declared limitation, or blocked by environment.

Never paste access tokens, JWTs, authorization URLs containing secrets, account ids, or full resource ARNs into a public issue.
