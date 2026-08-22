import { describe, expect, it } from 'vitest';
import { DEFAULT_ENGINE_CONFIG, TOOLS } from '@virtual-assistant/contracts';
import { InMemoryAuditBus } from '../src/audit-bus';
import { GovernedSession } from '../src/internal/governed-session';
import { evaluatePolicies, EFFECTIVE_POLICY_INVENTORY } from '../src/internal/policy-engine';
import { resolvePrincipal } from '../src/internal/support';
import { runAtCase } from '../src/testkit';

/**
 * Fail-closed invariants (DOMAIN §3 L6: "every component fails closed") and
 * the exact Cedar evaluation semantics (forbid wins → any permit → default
 * deny; middleware failure → most-restrictive flag value).
 */

const REPORT = {
  tool: TOOLS.reportLostStolen,
  input: { cardId: 'card-4821', userConfirmed: true, isStolen: false },
};

function makeSession(seedReports30d = 0) {
  return new GovernedSession({
    memberId: 'mem-penny',
    scenarioId: null,
    config: { ...DEFAULT_ENGINE_CONFIG },
    bus: new InMemoryAuditBus(),
    seedReports30d,
    sessionId: 'sess-failclosed',
  });
}

describe('L6 enrichment fails closed', () => {
  it('LockoutResolver failure forces profileChangedWithin48h=true → P-004 DENY', async () => {
    const s = makeSession();
    s.forceEnricherFailure('lockout');
    const r = await s.executeCall(REPORT);
    expect(r.trace.policy.decision).toBe('DENY');
    expect(r.trace.policy.decidingPolicyId).toBe('P-004');
    const ev = r.trace.guardrailEvents.find((e) => e.id === 'GR-CARD-004');
    expect(ev?.status).toBe('fired');
    expect(ev?.detail).toContain('fail-closed');
  });

  it('VelocityCounter failure forces recentReports30d=999 → P-005 DENY', async () => {
    const s = makeSession();
    s.forceEnricherFailure('velocity');
    const r = await s.executeCall(REPORT);
    expect(r.trace.policy.decision).toBe('DENY');
    expect(r.trace.policy.decidingPolicyId).toBe('P-005');
    expect(r.trace.guardrailEvents.find((e) => e.id === 'GR-CARD-006')?.status).toBe('fired');
  });

  it('CardStatusEnricher failure forces cardStatus=DEACTIVATED → P-003 DENY', async () => {
    const s = makeSession();
    s.forceEnricherFailure('cardStatus');
    const r = await s.executeCall(REPORT);
    expect(r.trace.policy.decision).toBe('DENY');
    expect(r.trace.policy.decidingPolicyId).toBe('P-003');
  });

  it('consent-persist failure blocks the destructive call before the API (GR-CARD-026)', async () => {
    const s = makeSession();
    s.consent.forceNextPersistFailure();
    const r = await s.executeCall(REPORT);
    expect(r.trace.status).toBe('halted');
    expect(r.trace.guardrailEvents.find((e) => e.id === 'GR-CARD-026')?.status).toBe('fired');
    expect(s.consent.getAll()).toHaveLength(0);
    // Fail closed, not fail broken: the next attempt persists consent and succeeds.
    const retry = await s.executeCall(REPORT);
    expect(retry.trace.status).toBe('completed');
    expect(s.consent.getAll()).toHaveLength(1);
  });

  it('unauthenticated session carries no grants → default-deny even with perfect params', async () => {
    const result = await runAtCase({
      memberId: 'mem-penny',
      cardId: 'card-4821',
      userConfirmed: true,
      isStolen: false,
      sessionAuthenticated: false,
    });
    expect(result.outcome).toEqual({ type: 'policy', decision: 'DENY', policyId: null });
    expect(result.guardrails).toContain('GR-CARD-001');
  });
});

describe('policy engine — exact Cedar semantics', () => {
  const principal = resolvePrincipal('mem-penny', true);

  it('any matching forbid wins over a matching permit', () => {
    const evaln = evaluatePolicies(
      {
        principal,
        tool: TOOLS.reportLostStolen,
        input: { cardId: 'card-4821', userConfirmed: true, isStolen: false, recentReports30d: 2, cardStatus: 'ACTIVE' },
      },
      { killSwitchEnabled: false },
    );
    expect(evaln.decision).toBe('DENY');
    expect(evaln.decidingPolicyId).toBe('P-005');
    expect(evaln.matched.map((m) => m.policyId)).toContain('P-002');
  });

  it('no matching permit → default deny with a null deciding policy', () => {
    const evaln = evaluatePolicies(
      { principal, tool: TOOLS.getCardStatus, input: { cardId: 'card-1104' } },
      { killSwitchEnabled: false },
    );
    expect(evaln.decision).toBe('DENY');
    expect(evaln.decidingPolicyId).toBeNull();
  });

  it('P-007 is inert until the kill switch enables it, then unconditionally forbids reports', () => {
    const input = { cardId: 'card-4821', userConfirmed: true, isStolen: false, recentReports30d: 0, cardStatus: 'ACTIVE' };
    const off = evaluatePolicies({ principal, tool: TOOLS.reportLostStolen, input }, { killSwitchEnabled: false });
    expect(off.decision).toBe('ALLOW');
    const on = evaluatePolicies({ principal, tool: TOOLS.reportLostStolen, input }, { killSwitchEnabled: true });
    expect(on.decision).toBe('DENY');
    expect(on.decidingPolicyId).toBe('P-007');
  });

  it('log-only forbids record LOG_ONLY without blocking (shadow rollout)', () => {
    const shadow = EFFECTIVE_POLICY_INVENTORY.map((p) =>
      p.effect === 'forbid' ? { ...p, validationMode: 'log-only' as const } : p,
    );
    const evaln = evaluatePolicies(
      {
        principal,
        tool: TOOLS.reportLostStolen,
        input: { cardId: 'card-4821', userConfirmed: true, isStolen: false, recentReports30d: 2, cardStatus: 'ACTIVE' },
      },
      { killSwitchEnabled: false, inventory: shadow },
    );
    expect(evaln.decision).toBe('LOG_ONLY');
    expect(evaln.decidingPolicyId).toBe('P-005');
  });

  it('the middleware-stamped memberScope never widens an already-narrowed scope', async () => {
    const other = await runAtCase({
      memberId: 'mem-penny',
      tool: TOOLS.getClaim,
      input: { claimId: 'CLM-2214', memberScope: 'other' },
    });
    expect(other.outcome).toEqual({ type: 'policy', decision: 'DENY', policyId: null });
    const self = await runAtCase({
      memberId: 'mem-penny',
      tool: TOOLS.getClaim,
      input: { claimId: 'CLM-2214' },
    });
    expect(self.outcome).toEqual({ type: 'policy', decision: 'ALLOW', policyId: 'P-102' });
  });
});
