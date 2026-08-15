# Security

This repository contains synthetic offline tests and a future live AWS field-trial plan. It must never contain AWS credentials, JWTs, OAuth tokens, authorization URLs, account ids, full resource ARNs, customer data, or provider-returned secret values.

## Reporting

Report a finding privately when it could enable cross-tenant access, credential disclosure, sandbox sharing, unauthorized session access, or resource-policy bypass. Do not open a public reproduction containing exploit mechanics or live identifiers.

Ordinary SDK drift, documentation gaps, unsupported regions, declared provider limitations, and local test failures that expose no customer boundary may be reported publicly.

## Live-trial rules

- Use a disposable sandbox account and least-privilege role.
- Use synthetic principals and payloads.
- Redact account ids and resource ARNs in public evidence.
- Record every created resource in the cleanup ledger.
- Verify cleanup before ending the trial.
