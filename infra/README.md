# AWS live-trial infrastructure

Nothing in this directory creates cloud resources yet. That is intentional: the account, region, resource ownership, budget, and supported AgentCore control-plane mechanism have not been selected. Shipping guessed infrastructure would turn an unverified assumption into executable documentation.

## Before provisioning

1. Copy `trial-manifest.example.json` to an untracked local file.
2. Name the disposable account, operator, region, cost ceiling, and cleanup deadline.
3. Confirm each required service exists in the selected region.
4. Resolve the exact least-privilege IAM actions from current AWS documentation.
5. Choose the supported provisioning surface for every resource: CloudFormation, Terraform provider, AWS CLI, or console.
6. Add each created resource to a private cleanup ledger immediately.

## Resource planes

| Plane | Resource or configuration needed |
| --- | --- |
| Bedrock LLM | enabled model or inference profile |
| Bedrock embeddings | enabled Titan or Cohere embedding model |
| AgentCore identity | workload identity and resource credential provider |
| AgentCore code | built-in or custom code-interpreter identifier |
| AgentCore sessions/memory | disposable Memory resource with known expiry policy |
| S3 artifacts | disposable bucket and prefix |
| S3 Vectors | disposable vector bucket and index |
| CloudWatch | disposable log group and stream prefix |
| X-Ray | trace delivery enabled for the trial role |

## Why IAM is not generated yet

The SDK command names are locally executable evidence; IAM action names, resource-level constraints, and condition keys are a separate control-plane contract. They can change and some operations do not support resource-level scoping. The live setup must verify them against AWS’s current Service Authorization Reference instead of deriving policy strings from SDK class names.

Use [PERMISSIONS_CHECKLIST.md](PERMISSIONS_CHECKLIST.md) to record that verification before any policy is attached.
