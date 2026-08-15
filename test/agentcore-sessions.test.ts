import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

import {
  BedrockAgentCoreClient,
  CreateEventCommand,
  ListEventsCommand,
} from '@aws-sdk/client-bedrock-agentcore';
import {
  agentCoreSessions,
  formatConformanceReport,
  runSessionLifecycleConformance,
} from 'agentfootprint/hosting';
import { describe, expect, it } from 'vitest';

import { sdkClientHarness } from './helpers/sdkHarness.js';

function envelope(text: string) {
  const now = Date.now();
  return {
    format: 'conversation-v1' as const,
    savedAt: now,
    data: {
      version: 1 as const,
      runId: 'offline-run',
      history: [{ role: 'user' as const, content: text }],
      lastCompletedIteration: 0,
      originalInput: { message: text },
      checkpointedAt: now,
      identity: { conversationId: 'offline-conversation', principal: 'ada' },
    },
  };
}

describe('AgentCore session adapters', () => {
  it('passes the shipped lifecycle conformance battery in local session-storage mode', async () => {
    const root = await mkdtemp(join(tmpdir(), 'afp-aws-session-conformance-'));
    const paths = new Map<object, string>();
    try {
      const report = await runSessionLifecycleConformance({
        name: 'agentCoreSessions(session-storage)-offline',
        createStore: () => {
          const path = join(root, `${randomUUID()}.json`);
          const store = agentCoreSessions({ store: 'session-storage', path });
          paths.set(store as object, path);
          return store;
        },
        corrupt: async (store, sessionId) => {
          const path = paths.get(store as object);
          if (!path) throw new Error('missing file path for conformance store');
          const parsed = JSON.parse(await readFile(path, 'utf8')) as {
            sessions: Record<string, unknown>;
          };
          parsed.sessions[sessionId] = 'present-but-not-an-envelope';
          await writeFile(path, JSON.stringify(parsed), 'utf8');
        },
      });

      expect(report.ok, formatConformanceReport(report)).toBe(true);
      expect(report.failed).toBe(0);
      expect(report.outcomes.length).toBeGreaterThanOrEqual(16);
      expect(report.outcomes).toContainEqual(
        expect.objectContaining({ case: 'unreadable-is-not-absent', status: 'passed' }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('writes JSON text through CreateEventCommand and hydrates it through ListEventsCommand', async () => {
    const events = new Map<string, Array<{ eventId: string; payload: unknown }>>();
    const sdk = sdkClientHarness((command, input) => {
      const key = `${String(input.actorId)}::${String(input.sessionId)}`;
      if (command instanceof CreateEventCommand) {
        const mine = events.get(key) ?? [];
        mine.push({ eventId: `e-${mine.length + 1}`, payload: input.payload });
        events.set(key, mine);
        return {};
      }
      if (command instanceof ListEventsCommand) {
        return { events: [...(events.get(key) ?? [])].reverse() };
      }
      throw new Error('unexpected command');
    });
    const sessions = agentCoreSessions({
      store: 'memory',
      memoryId: 'memory-local',
      actorId: 'support-agent',
      _sdk: {
        BedrockAgentCoreClient: sdk.Client as unknown as typeof BedrockAgentCoreClient,
        CreateEventCommand: CreateEventCommand as never,
        ListEventsCommand: ListEventsCommand as never,
      },
    });
    const stored = envelope('remember the charge');

    await sessions.persist('session-1', stored);
    const hydrated = await sessions.hydrate('session-1');

    expect(hydrated).toEqual(stored);
    expect(sdk.sent.map((row) => row.name)).toEqual([
      'CreateEventCommand',
      'ListEventsCommand',
    ]);
    expect(sdk.sent[0]?.input).toMatchObject({
      memoryId: 'memory-local',
      actorId: 'support-agent',
      sessionId: 'session-1',
    });
    const payload = sdk.sent[0]?.input.payload as Array<{ blob?: unknown }>;
    expect(typeof payload[0]?.blob).toBe('string');
    expect(JSON.parse(String(payload[0]?.blob))).toEqual(stored);
  });
});
