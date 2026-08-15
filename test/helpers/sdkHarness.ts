export interface CapturedCommand {
  readonly name: string;
  readonly input: Record<string, unknown>;
  readonly command: unknown;
}

export function sdkClientHarness(
  answer: (command: unknown, input: Record<string, unknown>) => unknown | Promise<unknown>,
) {
  const sent: CapturedCommand[] = [];
  const configurations: Array<Record<string, unknown>> = [];

  class Client {
    constructor(config: Record<string, unknown> = {}) {
      configurations.push(config);
    }

    async send(command: unknown): Promise<unknown> {
      const shaped = command as {
        readonly input?: Record<string, unknown>;
        readonly constructor?: { readonly name?: string };
      };
      const input = shaped.input ?? {};
      sent.push({ name: shaped.constructor?.name ?? 'UnknownCommand', input, command });
      return answer(command, input);
    }
  }

  return { Client, sent, configurations };
}
