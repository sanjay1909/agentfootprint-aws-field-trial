# AWS adapter inventory

This inventory is taken from the public `agentfootprint@9.46.2` package and verified against AWS SDK `3.1111.0` packages installed in this consumer repository.

| Public surface | SDK package | Commands pinned locally | Current local depth | Live next |
| --- | --- | --- | --- | --- |
| `bedrock` | Bedrock Runtime | `Converse`, `ConverseStream` | command existence; full non-stream request/response mapping | real completion, tool use, streaming, usage, model/region access |
| `bedrockEmbedder` | Bedrock Runtime | `InvokeModel` | command existence; Titan-shaped request and vector mapping | Titan/Cohere model access, dimensions, throttling |
| `agentCoreIdentity` | Bedrock AgentCore | resource OAuth token; workload token by user id and JWT | command existence; JWT precedence; tenant-aware user id; secret-safe refusal | workload identity, OAuth provider, consent, IAM, user separation |
| `agentCoreCodeRunner` | Bedrock AgentCore | start, invoke, stop interpreter | command existence; streamed result; modeled exception | managed isolation, runtime limits, timeout, billing, cleanup |
| `agentCoreSessions` | Bedrock AgentCore | create/list event | file-mode lifecycle conformance; memory-mode JSON wire round trip | managed durability, consistency, restart/resume, retention ownership |
| `AgentCoreStore` | Bedrock AgentCore | create/list/delete event; retrieve records | JSON wire; collision-resistant scope; put/get/delete; text retrieval mapping | real extraction, latency, pagination, isolation, eventual consistency |
| `BedrockAgentMemory` | Bedrock Agent Runtime | get/delete agent memory | real SDK export pin | real read/delete semantics and legacy-resource behavior |
| `s3VectorsStore` | S3 Vectors | get index; put/query/get/list/delete vectors | real SDK export pin | index preflight, dimensions, pagination, filters, tenant isolation |
| `s3Artifacts` | S3 | put/get/head/delete/list objects | real SDK export and modeled-error-name pins | stream bodies, metadata ticket size, missing key vs bucket, paging, cleanup |
| `cloudwatchObservability` / `agentcoreObservability` | CloudWatch Logs | put events; create stream | real SDK export pin | stream creation races, sequence behavior, delivery, throttling |
| `xrayObservability` | X-Ray | put trace segments | real SDK export pin | trace delivery, segment limits, rejection reporting |
| `agentCorePolicy` | Bedrock AgentCore | none | verified retired and fail-fast | none; policy belongs at AgentCore Gateway |

“Export pin” proves that the command or exception constructor really exists in the installed SDK. It does not prove that the adapter has permission to use it or that a configured AWS resource accepts the request.
