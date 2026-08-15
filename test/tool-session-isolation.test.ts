import { hashSessionKey, toolSessionKey } from 'agentfootprint';
import { describe, expect, it } from 'vitest';

function runContext(tenant: string | undefined, principal: string | undefined) {
  return {
    toolCallId: 'call-1',
    runId: 'run-1',
    sessionId: 'session-1',
    identity: {
      conversationId: 'session-1',
      ...(tenant !== undefined && { tenant }),
      ...(principal !== undefined && { principal }),
    },
  };
}

describe('tool-session isolation keys from agentfootprint 9.46.2', () => {
  it('does not let a tenant value donate the principal field boundary', () => {
    const first = toolSessionKey(runContext('acme/p=bob', 'x'), 'run');
    const second = toolSessionKey(runContext('acme', 'bob/p=x'), 'run');

    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(first).not.toBe(second);
  });

  it('keeps an absent identity field separate from a literal underscore', () => {
    const absent = toolSessionKey(runContext(undefined, 'ada'), 'session');
    const literal = toolSessionKey(runContext('_', 'ada'), 'session');

    expect(absent).toBeDefined();
    expect(literal).toBeDefined();
    expect(absent).not.toBe(literal);
  });

  it('publishes a stable join hash without publishing the isolation key', () => {
    const key = toolSessionKey(runContext('acme', 'ada@example.com'), 'run');
    if (!key) throw new Error('expected a run-scoped key');

    const digest = hashSessionKey(key);
    expect(digest).toMatch(/^[a-f0-9]{12}$/);
    expect(digest).not.toContain('acme');
    expect(digest).not.toContain('ada@example.com');
  });
});
