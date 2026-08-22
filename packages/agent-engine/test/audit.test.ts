import { describe, expect, it } from 'vitest';
import { DEFAULT_ENGINE_CONFIG, TOOLS, validateAuditEvent } from '@virtual-assistant/contracts';
import { InMemoryAuditBus } from '../src/audit-bus';
import { GovernedSession } from '../src/internal/governed-session';

/**
 * Audit invariants (DOMAIN §5 observability schema, GR-CARD-024/025):
 * exactly one schema-valid event per tool call — allowed, denied, or halted —
 * and never a PAN/SSN/CVV/PIN anywhere in the trail.
 */

function makeSession(bus: InMemoryAuditBus, seedReports30d = 0) {
  return new GovernedSession({
    memberId: 'mem-penny',
    scenarioId: null,
    config: { ...DEFAULT_ENGINE_CONFIG },
    bus,
    seedReports30d,
    sessionId: 'sess-audit',
  });
}

describe('audit trail invariants', () => {
  it('emits exactly one valid event per call across ALLOW, DENY, and HALT outcomes', async () => {
    const bus = new InMemoryAuditBus();
    const s = makeSession(bus, 2);
    await s.executeCall({ tool: TOOLS.getCardStatus, input: { cardId: 'card-4821' } }); // ALLOW
    await s.executeCall({
      tool: TOOLS.reportLostStolen,
      input: { cardId: 'card-4821', userConfirmed: true, isStolen: false },
    }); // DENY (P-005, velocity seed 2)
    s.consent.forceNextPersistFailure();
    await s.executeCall({
      tool: TOOLS.submitAppeal,
      input: { claimId: 'CLM-2214', userConfirmed: true },
    }); // HALT (GR-CARD-026)

    const events = bus.getAll();
    expect(events).toHaveLength(3);
    expect(events.map((e) => e.policyDecision)).toEqual(['ALLOW', 'DENY', 'ALLOW']);
    for (const e of events) {
      expect(validateAuditEvent(e)).toEqual([]);
    }
    expect(events[1]?.guardrailTriggers).toContain('GR-CARD-006');
    expect(events[2]?.guardrailTriggers).toContain('GR-CARD-026');
  });

  it('masks the card id and hashes the user in every event', async () => {
    const bus = new InMemoryAuditBus();
    const s = makeSession(bus);
    await s.executeCall({ tool: TOOLS.getCardStatus, input: { cardId: 'card-4821' } });
    const [e] = bus.getAll();
    expect(e?.cardIdMasked).toBe('••••4821');
    expect(e?.userIdHash).toBe('u-8f3a21c9');
    expect(e?.tool).toBe('cards-mcp___get_card_status');
  });

  it('keeps PANs out of the JSONL export even when a caller smuggles one into params', async () => {
    const bus = new InMemoryAuditBus();
    const s = makeSession(bus);
    await s.executeCall({
      tool: TOOLS.getCardStatus,
      input: { cardId: 'card-4821', note: 'my number is 4539 8721 0043 4821' },
    });
    const jsonl = bus.toJsonl();
    expect(jsonl).not.toMatch(/4539[ -]?8721/);
    expect(jsonl.trim().split('\n')).toHaveLength(1);
    for (const line of jsonl.trim().split('\n')) {
      expect(validateAuditEvent(JSON.parse(line))).toEqual([]);
    }
  });

  it('scrubs smuggled PII from the display input in the trace (GR-CARD-025)', async () => {
    const bus = new InMemoryAuditBus();
    const s = makeSession(bus);
    const r = await s.executeCall({
      tool: TOOLS.getCardStatus,
      input: { cardId: 'card-4821', note: 'ssn 123-45-6789' },
    });
    expect(JSON.stringify(r.trace.input)).not.toContain('123-45-6789');
    expect(r.trace.guardrailEvents.some((e) => e.id === 'GR-CARD-025' && e.status === 'fired')).toBe(true);
  });
});
