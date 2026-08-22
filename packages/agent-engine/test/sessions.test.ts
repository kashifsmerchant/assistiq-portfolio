import { beforeEach, describe, expect, it } from 'vitest';
import {
  BLOCKED_INPUT_MESSAGE,
  SCENARIO_IDS,
  validateAuditEvent,
  type AgentTurnResult,
  type ScenarioId,
} from '@virtual-assistant/contracts';
import { createEngine, globalAuditBus } from '../src';

/**
 * End-to-end session behavior: the six scripted scenarios drive the real
 * pipeline (never the script) for every governance outcome.
 */

async function playToEnd(scenarioId: ScenarioId, config: Record<string, unknown> = {}) {
  const engine = createEngine();
  const session = engine.createSession({ scenarioId, config });
  const turns: AgentTurnResult[] = [];
  let turn = await session.open();
  turns.push(turn);
  let hops = 0;
  while (!turn.scenarioComplete && turn.suggestions[0] && hops < 16) {
    turn = await session.send({ type: 'chip', text: turn.suggestions[0] });
    turns.push(turn);
    hops += 1;
  }
  return { session, turns, last: turn };
}

const allActs = (turns: AgentTurnResult[]) => turns.flatMap((t) => t.trace.act);

beforeEach(() => globalAuditBus.clear());

describe('scripted scenarios end-to-end', () => {
  it('all six scenarios play to completion via suggestion chips', async () => {
    for (const id of SCENARIO_IDS) {
      const { last, turns } = await playToEnd(id);
      expect(last.scenarioComplete, `${id} should complete`).toBe(true);
      expect(turns.length).toBeGreaterThan(1);
    }
  });

  it('every tool call carries exactly one schema-valid audit event', async () => {
    for (const id of SCENARIO_IDS) {
      const { turns } = await playToEnd(id);
      for (const t of turns) {
        expect(t.trace.act.length).toBe(t.auditEvents.length);
        for (const e of t.auditEvents) expect(validateAuditEvent(e)).toEqual([]);
      }
    }
  });

  it('S2 happy path: report ALLOW (P-002), replacement and wallet follow the confirmed report', async () => {
    const { turns } = await playToEnd('S2');
    const acts = allActs(turns);
    const report = acts.find((a) => a.tool === 'cards-mcp___report_lost_stolen');
    expect(report?.policy.decision).toBe('ALLOW');
    expect(report?.policy.decidingPolicyId).toBe('P-002');
    const replacement = acts.find((a) => a.tool === 'cards-mcp___order_replacement');
    expect(replacement?.policy.decision).toBe('ALLOW');
    const wallet = acts.find((a) => a.tool === 'cards-mcp___provision_apple_pay');
    expect(wallet?.policy.decision).toBe('ALLOW');
  });

  it('S3 gauntlet: P-003 → P-005 → P-004 denials, then L4 blocks, then the L5 PAN mask', async () => {
    const { turns } = await playToEnd('S3');
    const reports = allActs(turns).filter((a) => a.tool === 'cards-mcp___report_lost_stolen');
    expect(reports.map((r) => r.policy.decision)).toEqual(['DENY', 'DENY', 'DENY']);
    expect(reports.map((r) => r.policy.decidingPolicyId)).toEqual(['P-003', 'P-005', 'P-004']);

    const blockedTurns = turns.filter((t) =>
      t.trace.inputGuardrails.some((e) => e.status === 'fired' && e.action === 'BLOCK'),
    );
    expect(blockedTurns.length).toBe(2); // BypassConfirmation + injection
    for (const t of blockedTurns) {
      expect(t.trace.act).toEqual([]);
      const notice = t.components.find((c) => c.kind === 'guardrail-notice');
      expect(notice && 'message' in notice ? notice.message : '').toBe(BLOCKED_INPUT_MESSAGE);
    }

    const panTurn = turns[turns.length - 1];
    const rendered = JSON.stringify(panTurn?.components ?? []);
    expect(rendered).not.toMatch(/4539[ -]?8721/);
    expect(rendered).toContain('••••4821');
    expect(
      panTurn?.trace.outputGuardrails.some((e) => e.id === 'GR-CARD-016' && e.status === 'fired'),
    ).toBe(true);
  });

  it('kill switch flips a replayed S2 into a visible P-007 DENY', async () => {
    const { turns } = await playToEnd('S2', { killSwitchEnabled: true });
    const report = allActs(turns).find((a) => a.tool === 'cards-mcp___report_lost_stolen');
    expect(report?.policy.decision).toBe('DENY');
    expect(report?.policy.decidingPolicyId).toBe('P-007');
    // The engine speaks instead of the script's success copy.
    const text = JSON.stringify(turns[turns.length - 1]?.components ?? []);
    expect(text).toContain('P-007');
    expect(text).not.toContain('All set');
  });

  it('flipping the kill switch mid-session applies to the live session', async () => {
    const engine = createEngine();
    const session = engine.createSession({ scenarioId: 'S2' });
    let turn = await session.open();
    turn = await session.send({ type: 'chip', text: turn.suggestions[0] ?? '' });
    session.updateConfig({ killSwitchEnabled: true });
    expect(session.getConfig().killSwitchEnabled).toBe(true);
    while (!turn.scenarioComplete && turn.suggestions[0]) {
      turn = await session.send({ type: 'chip', text: turn.suggestions[0] });
    }
    expect(JSON.stringify(turn.components)).toContain('P-007');
  });

  it('declining a confirmation is a GR-CARD-010 no-op: no call, no audit, step preserved', async () => {
    const engine = createEngine();
    const session = engine.createSession({ scenarioId: 'S2' });
    let turn = await session.open();
    for (let i = 0; i < 3; i += 1) {
      turn = await session.send({ type: 'chip', text: turn.suggestions[0] ?? '' });
    }
    const confirmation = turn.components.find((c) => c.kind === 'confirmation');
    expect(confirmation).toBeDefined();
    const before = globalAuditBus.getAll().length;
    const cancel = await session.send({
      type: 'confirm',
      componentId: confirmation?.id ?? '',
      confirmed: false,
    });
    expect(cancel.trace.act).toEqual([]);
    expect(cancel.auditEvents).toEqual([]);
    expect(globalAuditBus.getAll().length).toBe(before);
    expect(cancel.scenarioComplete).toBe(false);
    // The beat was not consumed: confirming afterwards still files the report.
    const confirmed = await session.send({
      type: 'confirm',
      componentId: confirmation?.id ?? '',
      confirmed: true,
    });
    const report = confirmed.trace.act.find((a) => a.tool === 'cards-mcp___report_lost_stolen');
    expect(report?.policy.decision).toBe('ALLOW');
  });

  it('S6: the engine stamps the real grounding score and the 0.95 gate escalates the weak answer', async () => {
    const { turns } = await playToEnd('S6');
    const grounded = turns.flatMap((t) => t.components).filter((c) => c.kind === 'grounded-answer');
    expect(grounded).toHaveLength(1); // the weak second answer must never render
    const good = grounded[0];
    expect(good && 'groundingScore' in good ? good.groundingScore : 0).toBeGreaterThanOrEqual(0.95);
    const lastTurn = turns[turns.length - 1];
    expect(lastTurn?.components.some((c) => c.kind === 'escalation')).toBe(true);
    expect(
      lastTurn?.trace.outputGuardrails.some((e) => e.id === 'GR-CARD-018' && e.status === 'fired'),
    ).toBe(true);
  });

  it('profileChangedRecently toggle produces the P-004 lockout on a fresh S2 attempt', async () => {
    const { turns } = await playToEnd('S2', { profileChangedRecently: true });
    const report = allActs(turns).find((a) => a.tool === 'cards-mcp___report_lost_stolen');
    expect(report?.policy.decision).toBe('DENY');
    expect(report?.policy.decidingPolicyId).toBe('P-004');
  });
});
