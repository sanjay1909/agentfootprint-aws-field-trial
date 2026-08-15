import {
  BedrockAgentCoreClient,
  GetResourceOauth2TokenCommand,
  GetWorkloadAccessTokenForJWTCommand,
  GetWorkloadAccessTokenForUserIdCommand,
} from '@aws-sdk/client-bedrock-agentcore';
import { agentCoreIdentity } from 'agentfootprint/security';
import { describe, expect, it } from 'vitest';

import { sdkClientHarness } from './helpers/sdkHarness.js';

const sdkModule = (Client: unknown) =>
  ({
    BedrockAgentCoreClient: Client as typeof BedrockAgentCoreClient,
    GetResourceOauth2TokenCommand,
    GetWorkloadAccessTokenForUserIdCommand,
    GetWorkloadAccessTokenForJWTCommand,
  }) as never;

describe('AgentCore identity preserves user proof and secret boundaries', () => {
  it('exchanges the user JWT first and vends with the resulting workload token', async () => {
    const sdk = sdkClientHarness((command) => {
      if (command instanceof GetWorkloadAccessTokenForJWTCommand) {
        return { workloadAccessToken: 'scoped-workload-token' };
      }
      if (command instanceof GetResourceOauth2TokenCommand) {
        return { accessToken: 'resource-token' };
      }
      throw new Error('unexpected command');
    });
    const credentials = agentCoreIdentity({
      region: 'us-east-1',
      workloadName: 'support-agent',
      workloadIdentityToken: 'static-token-must-not-win',
      _sdk: sdkModule(sdk.Client),
    });

    const result = await credentials.getCredential({
      service: 'github',
      scopes: ['repo:read'],
      mode: 'user',
      identity: { tenant: 'acme', principal: 'ada' },
      userToken: 'user.jwt.secret',
    });

    expect(sdk.sent.map((row) => row.name)).toEqual([
      'GetWorkloadAccessTokenForJWTCommand',
      'GetResourceOauth2TokenCommand',
    ]);
    expect(sdk.sent[0]?.input).toEqual({
      workloadName: 'support-agent',
      userToken: 'user.jwt.secret',
    });
    expect(sdk.sent[1]?.input).toMatchObject({
      resourceCredentialProviderName: 'github',
      scopes: ['repo:read'],
      oauth2Flow: 'USER_FEDERATION',
      workloadIdentityToken: 'scoped-workload-token',
    });
    expect(result.status).toBe('issued');
    if (result.status !== 'issued') throw new Error('expected an issued credential');
    expect(result.credential.toHeaders()).toEqual({ authorization: 'Bearer resource-token' });
  });

  it('uses a tenant-aware user-id mapper when the caller has no JWT', async () => {
    const sdk = sdkClientHarness((command) => {
      if (command instanceof GetWorkloadAccessTokenForUserIdCommand) {
        return { workloadAccessToken: 'asserted-user-token' };
      }
      if (command instanceof GetResourceOauth2TokenCommand) return { accessToken: 'resource-token' };
      throw new Error('unexpected command');
    });
    const credentials = agentCoreIdentity({
      workloadName: 'support-agent',
      userIdFor: ({ tenant, principal }) =>
        tenant && principal ? `${tenant}:${principal}` : principal,
      _sdk: sdkModule(sdk.Client),
    });

    await credentials.getCredential({
      service: 'crm',
      mode: 'user',
      identity: { tenant: 'acme', principal: 'ada' },
    });

    expect(sdk.sent[0]?.input).toEqual({
      workloadName: 'support-agent',
      userId: 'acme:ada',
    });
  });

  it('refuses a missing exchange token without printing either secret', async () => {
    const sdk = sdkClientHarness((command) => {
      if (command instanceof GetWorkloadAccessTokenForJWTCommand) {
        return { diagnostic: 'server-secret-that-must-not-leak' };
      }
      return {};
    });
    const credentials = agentCoreIdentity({
      workloadName: 'support-agent',
      _sdk: sdkModule(sdk.Client),
    });

    let message = '';
    try {
      await credentials.getCredential({
        service: 'crm',
        mode: 'user',
        userToken: 'user-jwt-that-must-not-leak',
      });
    } catch (error) {
      message = String(error);
    }

    expect(message).toMatch(/workloadAccessToken/);
    expect(message).not.toContain('user-jwt-that-must-not-leak');
    expect(message).not.toContain('server-secret-that-must-not-leak');
  });
});
