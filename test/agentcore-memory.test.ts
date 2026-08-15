import {
  BedrockAgentCoreClient,
  CreateEventCommand,
  DeleteEventCommand,
  ListEventsCommand,
  RetrieveMemoryRecordsCommand,
} from '@aws-sdk/client-bedrock-agentcore';
import { AgentCoreStore, type MemoryEntry, type MemoryIdentity } from 'agentfootprint/memory';
import { describe, expect, it } from 'vitest';

import { sdkClientHarness } from './helpers/sdkHarness.js';

function entry(id: string, value: unknown): MemoryEntry {
  const now = Date.now();
  return {
    id,
    value,
    version: 1,
    createdAt: now,
    updatedAt: now,
    lastAccessedAt: now,
    accessCount: 0,
  };
}

function memorySdk() {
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
    if (command instanceof DeleteEventCommand) {
      events.set(
        key,
        (events.get(key) ?? []).filter((event) => event.eventId !== input.eventId),
      );
      return {};
    }
    if (command instanceof RetrieveMemoryRecordsCommand) {
      return {
        memoryRecordSummaries: [
          {
            memoryRecordId: 'record-1',
            content: { text: 'Refunds are available for duplicate charges.' },
            score: 0.93,
            memoryStrategyId: 'semantic-1',
            namespace: input.namespace,
            createdAt: new Date('2026-08-15T00:00:00Z'),
          },
        ],
      };
    }
    throw new Error('unexpected command');
  });

  const store = new AgentCoreStore({
    memoryId: 'memory-local',
    region: 'us-east-1',
    _sdk: {
      BedrockAgentCoreClient: sdk.Client as unknown as typeof BedrockAgentCoreClient,
      CreateEventCommand: CreateEventCommand as never,
      ListEventsCommand: ListEventsCommand as never,
      DeleteEventCommand: DeleteEventCommand as never,
      RetrieveMemoryRecordsCommand: RetrieveMemoryRecordsCommand as never,
    },
  });
  return { store, sdk };
}

describe('AgentCore memory preserves scope and SDK mapping', () => {
  it('keeps identities separate even when their old slash-joined forms would collide', async () => {
    const { store, sdk } = memorySdk();
    const first: MemoryIdentity = {
      tenant: 'acme/hr',
      principal: 'alice',
      conversationId: 'case_1',
    };
    const second: MemoryIdentity = {
      tenant: 'acme',
      principal: 'hr/alice',
      conversationId: 'case_1',
    };

    await store.put(first, entry('fact', { owner: 'first' }));
    await store.put(second, entry('fact', { owner: 'second' }));

    expect((await store.get(first, 'fact'))?.value).toEqual({ owner: 'first' });
    expect((await store.get(second, 'fact'))?.value).toEqual({ owner: 'second' });
    const creates = sdk.sent.filter((row) => row.name === 'CreateEventCommand');
    expect(creates[0]?.input.actorId).not.toBe(creates[1]?.input.actorId);
    expect(creates[0]?.input.sessionId).toBe(creates[1]?.input.sessionId);
  });

  it('stores JSON text, deletes the matching provider event, and retrieves by text', async () => {
    const { store, sdk } = memorySdk();
    const identity: MemoryIdentity = {
      tenant: 'acme',
      principal: 'ada',
      conversationId: 'billing-1',
    };

    await store.put(identity, entry('charge', { amount: 42 }));
    const put = sdk.sent.find((row) => row.name === 'CreateEventCommand');
    const payload = put?.input.payload as Array<{ blob?: unknown }>;
    expect(JSON.parse(String(payload[0]?.blob))).toMatchObject({
      id: 'charge',
      value: { amount: 42 },
    });

    const search = await store.search(identity, [], { text: 'duplicate charge', k: 3 });
    expect(search[0]).toMatchObject({
      score: 0.93,
      entry: {
        id: 'record-1',
        value: 'Refunds are available for duplicate charges.',
        metadata: { source: 'agentcore-memory-record' },
      },
    });
    const retrieve = sdk.sent.find((row) => row.name === 'RetrieveMemoryRecordsCommand');
    expect(retrieve?.input).toMatchObject({
      memoryId: 'memory-local',
      searchCriteria: { searchQuery: 'duplicate charge', topK: 3 },
      maxResults: 3,
    });

    await store.delete(identity, 'charge');
    expect(await store.get(identity, 'charge')).toBeNull();
    expect(sdk.sent.some((row) => row.name === 'DeleteEventCommand')).toBe(true);
  });

  it('declares the honest retrieval capability before any call', () => {
    const { store } = memorySdk();
    expect(store.supportsVectorSearch).toBe(false);
    expect(store.ranksBy).toBe('server-text');
  });
});
