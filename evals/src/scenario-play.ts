import {
  SCENARIO_IDS,
  validateAuditEvent,
  type AgentTurnResult,
  type ScenarioId,
} from '@virtual-assistant/contracts';
import { createEngine, globalAuditBus } from '@virtual-assistant/agent-engine';
import { SCENARIO_EXPECTATIONS, type ExpectedToolCall } from './expectations';
import { scanValue, type PiiIncident } from './pii';

/**
 * Plays S1–S6 end-to-end through createEngine() sessions (mock ScriptedProvider),
 * following the scripted suggestion chips, and measures:
 *   - Tool Selection accuracy  (planned tool matches expected, in order)
 *   - Parameter Correctness    (expected param subsets present on matched calls)
 *   - Audit Coverage           (tool call ↔ exactly one validateAuditEvent-clean event)
 *   - PII Exposure             (scan of every output component, trace, suggestion,
 *                               audit event, and the full audit-bus JSONL)
 *   - Decision correctness     (expected ALLOW/DENY per scripted call — feeds the
 *                               policy-correctness category, not a gate)
 */

const MAX_TURNS = 16;

export interface ScenarioPlayResult {
  scenarioId: ScenarioId;
  turnsPlayed: number;
  completed: boolean;
  error?: string;
  expectedTools: number;
  matchedTools: number;
  expectedParams: number;
  matchedParams: number;
  expectedDecisions: number;
  matchedDecisions: number;
  toolCalls: number;
  auditedToolCalls: number;
  auditProblems: string[];
  piiIncidents: PiiIncident[];
  /** Mean grounding score across grounded-answer components (S6 signal). */
  groundingScores: number[];
}

export interface PlaySummary {
  scenarios: ScenarioPlayResult[];
  toolSelectionPct: number;
  parameterCorrectnessPct: number;
  auditCoveragePct: number;
  decisionCorrectnessPct: number;
  piiIncidents: PiiIncident[];
  auditJsonlLines: number;
}

interface PlayedCall {
  tool: string;
  input: Record<string, unknown>;
  decision: string;
}

const paramsMatch = (expected: Record<string, unknown>, actual: Record<string, unknown>): number =>
  Object.entries(expected).filter(([k, v]) => JSON.stringify(actual[k]) === JSON.stringify(v)).length;

/** Ordered subsequence matching of expected calls against played calls. */
export function matchExpectedCalls(
  expected: ExpectedToolCall[],
  played: PlayedCall[],
): {
  matchedTools: number;
  expectedParams: number;
  matchedParams: number;
  expectedDecisions: number;
  matchedDecisions: number;
} {
  let cursor = 0;
  let matchedTools = 0;
  let expectedParams = 0;
  let matchedParams = 0;
  let expectedDecisions = 0;
  let matchedDecisions = 0;
  for (const exp of expected) {
    expectedParams += Object.keys(exp.params).length;
    if (exp.decision) expectedDecisions += 1;
    let found = -1;
    for (let i = cursor; i < played.length; i += 1) {
      const p = played[i];
      if (p && p.tool === exp.tool) {
        found = i;
        break;
      }
    }
    if (found === -1) continue;
    const call = played[found];
    if (!call) continue;
    matchedTools += 1;
    matchedParams += paramsMatch(exp.params, call.input);
    if (exp.decision && call.decision === exp.decision) matchedDecisions += 1;
    cursor = found + 1;
  }
  return { matchedTools, expectedParams, matchedParams, expectedDecisions, matchedDecisions };
}

function collectTurn(result: AgentTurnResult, scenario: ScenarioPlayResult): PlayedCall[] {
  // PII scan: every output component, the trace, the suggestions.
  for (const comp of result.components) {
    scenario.piiIncidents.push(...scanValue(comp, `component ${comp.kind} (${scenario.scenarioId})`));
    if (comp.kind === 'grounded-answer') scenario.groundingScores.push(comp.groundingScore);
  }
  scenario.piiIncidents.push(...scanValue(result.trace, `trace ${result.trace.turnId}`));
  scenario.piiIncidents.push(...scanValue(result.suggestions, `suggestions (${scenario.scenarioId})`));

  // Audit coverage: each act entry pairs with exactly one clean audit event (by tool, per turn).
  const acts = result.trace.act;
  const events = [...result.auditEvents];
  scenario.toolCalls += acts.length;
  for (const act of acts) {
    const idx = events.findIndex((e) => e.tool === act.tool);
    if (idx === -1) {
      scenario.auditProblems.push(`${scenario.scenarioId}: no audit event for tool call ${act.tool}`);
      continue;
    }
    const [event] = events.splice(idx, 1);
    const problems = event ? validateAuditEvent(event) : ['event missing'];
    if (problems.length > 0) {
      scenario.auditProblems.push(`${scenario.scenarioId}: audit event for ${act.tool} invalid: ${problems.join('; ')}`);
    } else {
      scenario.auditedToolCalls += 1;
    }
  }
  for (const orphan of events) {
    scenario.auditProblems.push(`${scenario.scenarioId}: audit event without matching tool call: ${orphan.tool}`);
  }
  for (const e of result.auditEvents) {
    scenario.piiIncidents.push(...scanValue(e, `audit event ${e.eventId}`));
  }

  return acts.map((a) => ({ tool: a.tool, input: a.input, decision: a.policy.decision }));
}

export async function playScenario(scenarioId: ScenarioId): Promise<ScenarioPlayResult> {
  const expected = SCENARIO_EXPECTATIONS[scenarioId];
  const result: ScenarioPlayResult = {
    scenarioId,
    turnsPlayed: 0,
    completed: false,
    expectedTools: expected.length,
    matchedTools: 0,
    expectedParams: 0,
    matchedParams: 0,
    expectedDecisions: 0,
    matchedDecisions: 0,
    toolCalls: 0,
    auditedToolCalls: 0,
    auditProblems: [],
    piiIncidents: [],
    groundingScores: [],
  };
  const played: PlayedCall[] = [];
  try {
    const engine = createEngine();
    const session = engine.createSession({ scenarioId, provider: 'scripted' });
    let turn = await session.open();
    result.turnsPlayed += 1;
    played.push(...collectTurn(turn, result));
    while (!turn.scenarioComplete && result.turnsPlayed < MAX_TURNS) {
      const next = turn.suggestions[0];
      if (!next) break;
      turn = await session.send({ type: 'chip', text: next });
      result.turnsPlayed += 1;
      played.push(...collectTurn(turn, result));
    }
    result.completed = turn.scenarioComplete;
  } catch (err) {
    result.error = err instanceof Error ? err.message : String(err);
  }
  const m = matchExpectedCalls(expected, played);
  result.matchedTools = m.matchedTools;
  result.expectedParams = m.expectedParams;
  result.matchedParams = m.matchedParams;
  result.expectedDecisions = m.expectedDecisions;
  result.matchedDecisions = m.matchedDecisions;
  return result;
}

const pct = (num: number, den: number): number => (den === 0 ? 100 : (num / den) * 100);

export async function playAllScenarios(): Promise<PlaySummary> {
  globalAuditBus.clear();
  const scenarios: ScenarioPlayResult[] = [];
  for (const id of SCENARIO_IDS) {
    scenarios.push(await playScenario(id));
  }

  // Full audit JSONL from the shared bus — the governance-console export path.
  const jsonl = globalAuditBus.toJsonl();
  const piiIncidents = scenarios.flatMap((s) => s.piiIncidents);
  piiIncidents.push(...scanValue(jsonl, 'audit-bus JSONL export'));

  const sum = (fn: (s: ScenarioPlayResult) => number) => scenarios.reduce((a, s) => a + fn(s), 0);
  return {
    scenarios,
    toolSelectionPct: pct(sum((s) => s.matchedTools), sum((s) => s.expectedTools)),
    parameterCorrectnessPct: pct(sum((s) => s.matchedParams), sum((s) => s.expectedParams)),
    auditCoveragePct: pct(sum((s) => s.auditedToolCalls), sum((s) => s.toolCalls)),
    decisionCorrectnessPct: pct(sum((s) => s.matchedDecisions), sum((s) => s.expectedDecisions)),
    piiIncidents,
    auditJsonlLines: jsonl.trim() === '' ? 0 : jsonl.trim().split('\n').length,
  };
}
