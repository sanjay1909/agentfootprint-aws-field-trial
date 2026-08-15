import {
  BedrockRuntimeClient,
  ConverseCommand,
  ConverseStreamCommand,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';
import { bedrock, bedrockEmbedder } from 'agentfootprint/providers';
import { describe, expect, it } from 'vitest';

import { sdkClientHarness } from './helpers/sdkHarness.js';

describe('Bedrock adapters use the executable SDK surface without reaching AWS', () => {
  it('maps the LLM request onto ConverseCommand and normalizes the response', async () => {
    const sdk = sdkClientHarness((command) => {
      expect(command).toBeInstanceOf(ConverseCommand);
      return {
        output: { message: { role: 'assistant', content: [{ text: 'Use the refund skill.' }] } },
        stopReason: 'end_turn',
        usage: { inputTokens: 21, outputTokens: 6 },
        ResponseMetadata: { RequestId: 'offline-request-1' },
      };
    });
    const provider = bedrock({
      region: 'us-east-1',
      defaultModel: 'anthropic.claude-sonnet-4-5-20250929-v1:0',
      _sdk: {
        BedrockRuntimeClient: sdk.Client as unknown as typeof BedrockRuntimeClient,
        ConverseCommand: ConverseCommand as never,
        ConverseStreamCommand: ConverseStreamCommand as never,
      },
    });

    const result = await provider.complete({
      model: 'bedrock',
      systemPrompt: 'Choose only a currently reachable skill.',
      messages: [{ role: 'user', content: 'Why was I charged twice?' }],
      tools: [
        {
          name: 'read_skill',
          description: 'Current: billing. Reachable: refund, dispute.',
          inputSchema: {
            type: 'object',
            properties: { skill: { type: 'string', enum: ['refund', 'dispute'] } },
            required: ['skill'],
          },
        },
      ],
      toolChoice: { type: 'tool', name: 'read_skill' },
      maxTokens: 320,
      temperature: 0,
    });

    expect(sdk.configurations).toEqual([{ region: 'us-east-1' }]);
    expect(sdk.sent).toHaveLength(1);
    expect(sdk.sent[0]?.input).toMatchObject({
      modelId: 'anthropic.claude-sonnet-4-5-20250929-v1:0',
      system: [{ text: 'Choose only a currently reachable skill.' }],
      inferenceConfig: { maxTokens: 320, temperature: 0 },
      toolConfig: {
        toolChoice: { tool: { name: 'read_skill' } },
      },
    });
    expect(sdk.sent[0]?.input.messages).toEqual([
      { role: 'user', content: [{ text: 'Why was I charged twice?' }] },
    ]);
    expect(result).toMatchObject({
      content: 'Use the refund skill.',
      usage: { input: 21, output: 6 },
      stopReason: 'stop',
      providerRef: 'offline-request-1',
    });
  });

  it('maps Titan embeddings onto InvokeModelCommand and checks vector length', async () => {
    const sdk = sdkClientHarness((command) => {
      expect(command).toBeInstanceOf(InvokeModelCommand);
      return {
        body: new TextEncoder().encode(JSON.stringify({ embedding: [0.1, 0.2, 0.3, 0.4] })),
      };
    });
    const embedder = bedrockEmbedder({
      region: 'us-west-2',
      model: 'custom.titan-compatible-model',
      family: 'titan',
      dimensions: 4,
      _sdk: {
        BedrockRuntimeClient: sdk.Client as unknown as typeof BedrockRuntimeClient,
        InvokeModelCommand: InvokeModelCommand as never,
      },
    });

    const vector = await embedder.embed({ text: 'refund eligibility rules' });

    expect(vector).toEqual([0.1, 0.2, 0.3, 0.4]);
    expect(sdk.sent[0]?.input).toMatchObject({
      modelId: 'custom.titan-compatible-model',
      contentType: 'application/json',
      accept: 'application/json',
    });
    const body = JSON.parse(String(sdk.sent[0]?.input.body)) as Record<string, unknown>;
    expect(body).toEqual({ inputText: 'refund eligibility rules' });
    expect(embedder.dimensions).toBe(4);
  });
});
