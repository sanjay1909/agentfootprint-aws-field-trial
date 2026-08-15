# Least-privilege permissions checklist

Complete this against current AWS documentation when the trial account is ready. Do not treat an SDK command name as proof of an IAM action name.

| Adapter plane | Operations to authorize | Resource scope verified | Conditions verified | Evidence link |
| --- | --- | --- | --- | --- |
| Bedrock model | Converse and streaming converse | pending | pending | pending |
| Bedrock embedder | invoke embedding model | pending | pending | pending |
| AgentCore identity | workload-token exchanges and resource token vending | pending | pending | pending |
| AgentCore code | start, invoke, and stop interpreter session | pending | pending | pending |
| AgentCore memory | create/list/delete events and retrieve records | pending | pending | pending |
| Legacy agent memory | get and delete agent memory | pending | pending | pending |
| S3 artifacts | put/get/head/delete/list under trial prefix | pending | pending | pending |
| S3 Vectors | get index and put/query/get/list/delete vectors | pending | pending | pending |
| CloudWatch Logs | create stream and put events | pending | pending | pending |
| X-Ray | put trace segments | pending | pending | pending |

The final role should exclude control-plane deletion outside the trial prefix and should not be reusable by production workloads.
