import {
  BedrockAgentCoreClient,
  InvokeCodeInterpreterCommand,
  StartCodeInterpreterSessionCommand,
  StopCodeInterpreterSessionCommand,
} from '@aws-sdk/client-bedrock-agentcore';
import { agentCoreCodeRunner } from 'agentfootprint/providers';
import { describe, expect, it } from 'vitest';

import { sdkClientHarness } from './helpers/sdkHarness.js';

describe('AgentCore code runner maps the managed session protocol locally', () => {
  it('uses Start → streamed Invoke → Stop and reports the actual output', async () => {
    const sdk = sdkClientHarness((command) => {
      if (command instanceof StartCodeInterpreterSessionCommand) return { sessionId: 'ci-local-1' };
      if (command instanceof InvokeCodeInterpreterCommand) {
        return {
          sessionId: 'ci-local-1',
          stream: (async function* () {
            yield {
              result: {
                structuredContent: { stdout: '42\n', stderr: '', exitCode: 0 },
              },
            };
          })(),
        };
      }
      if (command instanceof StopCodeInterpreterSessionCommand) return { sessionId: 'ci-local-1' };
      throw new Error('unexpected command');
    });
    const runner = agentCoreCodeRunner({
      region: 'us-east-1',
      identifier: 'aws.codeinterpreter.v1',
      _sdk: {
        BedrockAgentCoreClient: sdk.Client as unknown as typeof BedrockAgentCoreClient,
        StartCodeInterpreterSessionCommand: StartCodeInterpreterSessionCommand as never,
        InvokeCodeInterpreterCommand: InvokeCodeInterpreterCommand as never,
        StopCodeInterpreterSessionCommand: StopCodeInterpreterSessionCommand as never,
      },
    });

    const session = await runner.start({ key: 't=acme/p=ada/r=run-1', language: 'python' });
    const result = await session.execute({ code: 'print(6 * 7)', language: 'python' });
    await session.stop();

    expect(sdk.sent.map((row) => row.name)).toEqual([
      'StartCodeInterpreterSessionCommand',
      'InvokeCodeInterpreterCommand',
      'StopCodeInterpreterSessionCommand',
    ]);
    expect(sdk.sent[1]?.input).toEqual({
      codeInterpreterIdentifier: 'aws.codeinterpreter.v1',
      sessionId: 'ci-local-1',
      name: 'executeCode',
      arguments: { code: 'print(6 * 7)', language: 'python' },
    });
    expect(sdk.sent[2]?.input).toEqual({
      codeInterpreterIdentifier: 'aws.codeinterpreter.v1',
      sessionId: 'ci-local-1',
    });
    expect(result).toMatchObject({ ok: true, stdout: '42\n', stderr: '', exitCode: 0 });
  });

  it('raises a modeled stream exception instead of reporting empty success', async () => {
    const sdk = sdkClientHarness((command) => {
      if (command instanceof StartCodeInterpreterSessionCommand) return { sessionId: 'ci-local-2' };
      if (command instanceof InvokeCodeInterpreterCommand) {
        return {
          stream: (async function* () {
            yield { accessDeniedException: { message: 'not authorized to invoke' } };
          })(),
        };
      }
      return {};
    });
    const runner = agentCoreCodeRunner({
      identifier: 'aws.codeinterpreter.v1',
      _sdk: {
        BedrockAgentCoreClient: sdk.Client as unknown as typeof BedrockAgentCoreClient,
        StartCodeInterpreterSessionCommand: StartCodeInterpreterSessionCommand as never,
        InvokeCodeInterpreterCommand: InvokeCodeInterpreterCommand as never,
        StopCodeInterpreterSessionCommand: StopCodeInterpreterSessionCommand as never,
      },
    });

    const session = await runner.start({ key: 'isolated-run' });
    await expect(session.execute({ code: 'print(42)' })).rejects.toThrow(
      /accessDeniedException|not authorized/i,
    );
  });
});
