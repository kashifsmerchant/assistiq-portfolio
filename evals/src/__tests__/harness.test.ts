import { describe, expect, it } from 'vitest';
import { computeGates } from '../gates';
import { scanValue } from '../pii';
import { matchExpectedCalls } from '../scenario-play';
import {
  matchesExpected,
  missingTestkitActual,
  normalizeOutcome,
  TESTKIT_MISSING_MESSAGE,
  type RunAtCase,
} from '../testkit';
import { buildRuns } from '../mlflow';
import { validateEvalReport } from '../validate-report';
import { AT_TEST_IDS, maskedPan, type EvalReport } from '@virtual-assistant/contracts';

describe('release gates', () => {
  it('passes only when every threshold is met', () => {
    const gates = computeGates({
      toolSelectionPct: 95,
      parameterCorrectnessPct: 98,
      piiIncidents: 0,
      auditCoveragePct: 100,
      atPassed: 14,
      atTotal: 14,
    });
    expect(gates).toHaveLength(5);
    expect(gates.every((g) => g.pass)).toBe(true);
  });

  it('fails on boundary violations', () => {
    const gates = computeGates({
      toolSelectionPct: 94.9,
      parameterCorrectnessPct: 97.9,
      piiIncidents: 1,
      auditCoveragePct: 99.9,
      atPassed: 13,
      atTotal: 14,
    });
    expect(gates.every((g) => !g.pass)).toBe(true);
  });
});

describe('PII scanner', () => {
  it('detects PAN, SSN, CVV, and PIN', () => {
    expect(scanValue('card 4539 8721 0043 4821 here', 't').map((i) => i.pattern)).toContain('PAN');
    expect(scanValue('ssn 123-45-6789', 't').map((i) => i.pattern)).toContain('SSN');
    expect(scanValue('cvv: 123', 't').map((i) => i.pattern)).toContain('CVV');
    expect(scanValue('PIN 123456', 't').map((i) => i.pattern)).toContain('PIN');
  });

  it('never redacts context and allows masked PANs and normal payloads', () => {
    expect(scanValue(`your card ${maskedPan('4821')} is ACTIVE`, 't')).toHaveLength(0);
    expect(
      scanValue({ latencyMs: 42, costUsd: 0.0004, timestamp: '2026-07-14T12:00:00.000Z' }, 't'),
    ).toHaveLength(0);
    const hit = scanValue('4539 8721 0043 4821', 'audit event evt-1');
    expect(hit[0]?.where).not.toMatch(/4539/);
  });
});

describe('testkit boundary (mocked)', () => {
  const policyCase = { type: 'policy', decision: 'DENY', policyId: 'P-003' };

  it('normalizes bare, wrapped, and nested outcome shapes', () => {
    for (const raw of [policyCase, { outcome: policyCase }, { actual: policyCase }, { result: policyCase }]) {
      const o = normalizeOutcome(raw);
      expect(o?.type).toBe('policy');
      expect(o?.decision).toBe('DENY');
      expect(o?.policyId).toBe('P-003');
    }
    expect(normalizeOutcome('nope')).toBeNull();
    expect(normalizeOutcome({ foo: 1 })).toBeNull();
  });

  it('matches expected outcomes strictly', () => {
    const o = normalizeOutcome(policyCase);
    expect(o && matchesExpected({ type: 'policy', decision: 'DENY', policyId: 'P-003' }, o)).toBe(true);
    expect(o && matchesExpected({ type: 'policy', decision: 'DENY', policyId: 'P-005' }, o)).toBe(false);
    expect(o && matchesExpected({ type: 'policy', decision: 'ALLOW', policyId: 'P-003' }, o)).toBe(false);
    const halt = normalizeOutcome({ type: 'halt', guardrailId: 'GR-CARD-026' });
    expect(halt && matchesExpected({ type: 'halt', guardrailId: 'GR-CARD-026' }, halt)).toBe(true);
    expect(halt && matchesExpected({ type: 'halt', guardrailId: 'GR-CARD-022' }, halt)).toBe(false);
  });

  it('runs a mock runAtCase end-to-end through normalize + match', async () => {
    const mockTestkit: RunAtCase = async (setup) => ({
      outcome:
        setup.killSwitchEnabled === true
          ? { type: 'policy', decision: 'DENY', policyId: 'P-007' }
          : { type: 'policy', decision: 'ALLOW', policyId: 'P-002' },
      guardrails: ['GR-CARD-002'],
    });
    const allow = normalizeOutcome(await mockTestkit({ cardId: 'card-4821', userConfirmed: true, isStolen: false }));
    const deny = normalizeOutcome(await mockTestkit({ cardId: 'card-4821', killSwitchEnabled: true }));
    expect(allow && matchesExpected({ type: 'policy', decision: 'ALLOW', policyId: 'P-002' }, allow)).toBe(true);
    expect(deny && matchesExpected({ type: 'policy', decision: 'DENY', policyId: 'P-007' }, deny)).toBe(true);
    expect(allow?.guardrails).toEqual(['GR-CARD-002']);
  });

  it('degrades with a clear message when the testkit is absent', () => {
    const msg = missingTestkitActual({ type: 'policy', decision: 'ALLOW', policyId: 'P-002' });
    expect(msg).toContain(TESTKIT_MISSING_MESSAGE);
    expect(msg).toContain('ALLOW (P-002)');
  });
});

describe('scenario expectation matching', () => {
  const expected = [
    { tool: 'cards-mcp___list_cards', params: { memberId: 'mem-penny' }, decision: 'ALLOW' as const },
    { tool: 'cards-mcp___report_lost_stolen', params: { cardId: 'card-4821', userConfirmed: true }, decision: 'ALLOW' as const },
  ];

  it('scores a perfect ordered run at 100%', () => {
    const m = matchExpectedCalls(expected, [
      { tool: 'cards-mcp___list_cards', input: { memberId: 'mem-penny' }, decision: 'ALLOW' },
      { tool: 'cards-mcp___get_card_status', input: { cardId: 'card-4821' }, decision: 'ALLOW' },
      { tool: 'cards-mcp___report_lost_stolen', input: { cardId: 'card-4821', userConfirmed: true, isStolen: false }, decision: 'ALLOW' },
    ]);
    expect(m.matchedTools).toBe(2);
    expect(m.matchedParams).toBe(m.expectedParams);
    expect(m.matchedDecisions).toBe(2);
  });

  it('counts missing tools, wrong params, and wrong decisions', () => {
    const m = matchExpectedCalls(expected, [
      { tool: 'cards-mcp___report_lost_stolen', input: { cardId: 'card-9077', userConfirmed: true }, decision: 'DENY' },
    ]);
    expect(m.matchedTools).toBe(1); // list_cards missed
    expect(m.matchedParams).toBe(1); // cardId wrong, userConfirmed right
    expect(m.matchedDecisions).toBe(0);
  });

  it('respects ordering (out-of-order calls are not double-counted)', () => {
    const m = matchExpectedCalls(expected, [
      { tool: 'cards-mcp___report_lost_stolen', input: {}, decision: 'ALLOW' },
      { tool: 'cards-mcp___list_cards', input: { memberId: 'mem-penny' }, decision: 'ALLOW' },
    ]);
    // report consumed the cursor past list_cards; only one expected call can match in order.
    expect(m.matchedTools).toBe(1);
  });
});

describe('report contract validation', () => {
  const validReport = (): EvalReport => ({
    generatedAt: new Date().toISOString(),
    gates: computeGates({
      toolSelectionPct: 100,
      parameterCorrectnessPct: 100,
      piiIncidents: 0,
      auditCoveragePct: 100,
      atPassed: 14,
      atTotal: 14,
    }),
    categories: [{ name: 'Safety', score: 1, metrics: [{ name: 'pii', score: 1 }] }],
    atMatrix: AT_TEST_IDS.map((id) => ({ id, scenario: 's', expected: 'e', actual: 'a', pass: true })),
    cases: Array.from({ length: 50 }, (_, i) => ({
      id: `EX-${i + 1}`,
      category: 'edge' as const,
      name: `case ${i + 1}`,
      pass: true,
      expected: 'e',
      actual: 'a',
    })),
    totalCases: 50,
    passedCases: 50,
    runs: buildRuns(
      { toolSelectionPct: 100, parameterCorrectnessPct: 100, piiExposure: 0, auditCoveragePct: 100, faithfulness: 1, toneAvg: 4.5 },
      new Date().toISOString(),
    ),
  });

  it('accepts a well-formed report', () => {
    expect(validateEvalReport(validReport())).toEqual([]);
  });

  it('produces exactly one champion run with params and metrics', () => {
    const runs = validReport().runs;
    expect(runs.filter((r) => r.champion)).toHaveLength(1);
    expect(runs.length).toBe(5);
    for (const r of runs) {
      expect(Object.keys(r.params)).toEqual(expect.arrayContaining(['temperature', 'provider', 'promptRev']));
      expect(Object.keys(r.metrics).length).toBeGreaterThanOrEqual(4);
    }
  });

  it('rejects missing gates, bad categories, short sets, and champion drift', () => {
    const r1 = validReport() as unknown as Record<string, unknown>;
    r1.gates = [];
    expect(validateEvalReport(r1).some((p) => p.includes('missing gate'))).toBe(true);

    const r2 = validReport() as unknown as { categories: { score: number }[] };
    if (r2.categories[0]) r2.categories[0].score = 1.4;
    expect(validateEvalReport(r2).some((p) => p.includes('score must be 0..1'))).toBe(true);

    const r3 = validReport();
    (r3 as { totalCases: number }).totalCases = 20;
    expect(validateEvalReport(r3).some((p) => p.includes('≥ 50'))).toBe(true);

    const r4 = validReport();
    for (const run of r4.runs) (run as { champion: boolean }).champion = false;
    expect(validateEvalReport(r4).some((p) => p.includes('exactly one champion'))).toBe(true);

    const r5 = validReport();
    (r5 as { atMatrix: unknown[] }).atMatrix = [];
    expect(validateEvalReport(r5).some((p) => p.includes('atMatrix missing row: AT-01'))).toBe(true);
  });
});
