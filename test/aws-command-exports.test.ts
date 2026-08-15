import * as agentRuntime from '@aws-sdk/client-bedrock-agent-runtime';
import * as agentCore from '@aws-sdk/client-bedrock-agentcore';
import * as bedrockRuntime from '@aws-sdk/client-bedrock-runtime';
import * as cloudWatchLogs from '@aws-sdk/client-cloudwatch-logs';
import * as s3 from '@aws-sdk/client-s3';
import * as s3Vectors from '@aws-sdk/client-s3vectors';
import * as xray from '@aws-sdk/client-xray';
import { describe, expect, it } from 'vitest';

interface AdapterPin {
  readonly adapter: string;
  readonly sdk: Record<string, unknown>;
  readonly client: string;
  readonly commands: readonly string[];
}

const pins: readonly AdapterPin[] = [
  {
    adapter: 'agentCoreIdentity',
    sdk: agentCore,
    client: 'BedrockAgentCoreClient',
    commands: [
      'GetResourceOauth2TokenCommand',
      'GetWorkloadAccessTokenForUserIdCommand',
      'GetWorkloadAccessTokenForJWTCommand',
    ],
  },
  {
    adapter: 'AgentCoreStore',
    sdk: agentCore,
    client: 'BedrockAgentCoreClient',
    commands: [
      'CreateEventCommand',
      'ListEventsCommand',
      'DeleteEventCommand',
      'RetrieveMemoryRecordsCommand',
    ],
  },
  {
    adapter: 'agentCoreSessions',
    sdk: agentCore,
    client: 'BedrockAgentCoreClient',
    commands: ['CreateEventCommand', 'ListEventsCommand'],
  },
  {
    adapter: 'agentCoreCodeRunner',
    sdk: agentCore,
    client: 'BedrockAgentCoreClient',
    commands: [
      'StartCodeInterpreterSessionCommand',
      'InvokeCodeInterpreterCommand',
      'StopCodeInterpreterSessionCommand',
    ],
  },
  {
    adapter: 'BedrockAgentMemory',
    sdk: agentRuntime,
    client: 'BedrockAgentRuntimeClient',
    commands: ['GetAgentMemoryCommand', 'DeleteAgentMemoryCommand'],
  },
  {
    adapter: 's3VectorsStore',
    sdk: s3Vectors,
    client: 'S3VectorsClient',
    commands: [
      'GetIndexCommand',
      'PutVectorsCommand',
      'QueryVectorsCommand',
      'GetVectorsCommand',
      'ListVectorsCommand',
      'DeleteVectorsCommand',
    ],
  },
  {
    adapter: 's3Artifacts',
    sdk: s3,
    client: 'S3Client',
    commands: [
      'PutObjectCommand',
      'GetObjectCommand',
      'HeadObjectCommand',
      'DeleteObjectCommand',
      'ListObjectsV2Command',
    ],
  },
  {
    adapter: 'cloudwatchObservability / agentcoreObservability',
    sdk: cloudWatchLogs,
    client: 'CloudWatchLogsClient',
    commands: ['PutLogEventsCommand', 'CreateLogStreamCommand'],
  },
  {
    adapter: 'xrayObservability',
    sdk: xray,
    client: 'XRayClient',
    commands: ['PutTraceSegmentsCommand'],
  },
  {
    adapter: 'bedrockEmbedder',
    sdk: bedrockRuntime,
    client: 'BedrockRuntimeClient',
    commands: ['InvokeModelCommand'],
  },
  {
    adapter: 'bedrock',
    sdk: bedrockRuntime,
    client: 'BedrockRuntimeClient',
    commands: ['ConverseCommand', 'ConverseStreamCommand'],
  },
];

describe('the installed AWS SDK matches every published adapter command pin', () => {
  for (const pin of pins) {
    it(pin.adapter, () => {
      expect(pin.sdk[pin.client], `${pin.client} is not exported`).toBeTypeOf('function');
      for (const name of pin.commands) {
        const Command = pin.sdk[name];
        expect(Command, `${name} is not exported`).toBeTypeOf('function');
        const instance = new (Command as new (input: Record<string, unknown>) => object)({});
        expect(instance).toHaveProperty('input');
      }
    });
  }

  it('keeps the retired AgentCore policy adapter command-free', async () => {
    const { agentCorePolicy } = await import('agentfootprint/security');
    expect(() => agentCorePolicy({} as never)).toThrow(/retired|Gateway/i);
    expect(agentCore).not.toHaveProperty('EvaluatePolicyCommand');
  });

  it('pins the S3 exception names used to distinguish a missing key from a missing bucket', () => {
    for (const name of ['NoSuchKey', 'NotFound', 'NoSuchBucket']) {
      expect((s3 as Record<string, unknown>)[name], `${name} is not exported`).toBeTypeOf(
        'function',
      );
    }
  });
});
