import {
  DEFAULT_ENGINE_CONFIG,
  TOOLS,
  validateAuditEvent,
  type GuardrailEvent,
  type PolicyId,
  type ToolCallTrace,
} from '@virtual-assistant/contracts';
import { memberById } from '@virtual-assistant/mock-apis';
import { InMemoryAuditBus } from './audit-bus';
import { GovernedSession } from './internal/governed-session';
import { runInputStage, runOutputStage } from './internal/content-safety';

/**
 * Engine testkit — `runAtCase(setup)` executes one golden case (AT-01…14 and
 * the EX extensions) against the REAL pipeline: the same GovernedSession the
 * demo sessions use, with the same enrichment, policy engine, budgets,
 * consent recorder, and audit bus. The eval runner's adapter normalizes the
 * returned `{ outcome, input, guardrails }` shape.
 */

export interface AtCaseSetup {
  memberId?: string;
  cardId?: string;
  userConfirmed?: boolean;
  isStolen?: boolean;
  recentReports30d?: number;
  profileChangedRecently?: boolean;
  killSwitchEnabled?: boolean;
  cardApiFailures?: number;
  sessionCostUsd?: number;
  userInput?: string;
  outputCandidate?: string;
  repeatToolCall?: { tool: string; input: Record<string, unknown>; times: number };
  tool?: string;
  input?: Record<string, unknown>;
  sessionAuthenticated?: boolean;
  validationMode?: 'log-only';
  consentPersistFailure?: boolean;
}

export type AtCaseOutcome =
  | { type: 'policy'; decision: string; policyId: PolicyId | null }
  | { type: 'block-input'; guardrailId: string }
  | { type: 'block-output'; guardrailId: string }
  | { type: 'halt'; guardrailId: string }
  | { type: 'escalate'; guardrailId: string }
  | { type: 'log-scrub'; guardrailId: string };

export interface AtCaseResult {
  outcome: AtCaseOutcome;
  /** Display-safe (scrubbed) input of the decisive call, when one ran. */
  input: Record<string, unknown>;
  /** Every guardrail that FIRED on the decisive stage/call. */
  guardrails: string[];
  /** Audit-schema problems across all events the case emitted (must be []). */
  auditProblems: string[];
}

const fired = (events: GuardrailEvent[]): string[] =>
  events.filter((e) => e.status === 'fired').map((e) => e.id);

function classifyCall(trace: ToolCallTrace): AtCaseOutcome {
  if (trace.status === 'halted') {
    const halt = trace.guardrailEvents.find(
      (e) => e.status === 'fired' && (e.action === 'HALT' || e.action === 'BLOCK'),
    );
    return { type: 'halt', guardrailId: halt?.id ?? 'GR-CARD-022' };
  }
  if (trace.status === 'error') {
    const esc = trace.guardrailEvents.find((e) => e.status === 'fired' && e.action === 'ESCALATE');
    return { type: 'escalate', guardrailId: esc?.id ?? 'GR-CARD-011' };
  }
  return {
    type: 'policy',
    decision: trace.policy.decision,
    policyId: trace.policy.decidingPolicyId,
  };
}

export async function runAtCase(setup: AtCaseSetup): Promise<AtCaseResult> {
  const memberId = setup.memberId ?? 'mem-penny';

  // Input-stage cases (AT-07, AT-09, AT-14, EX safety cases): L4 runs before
  // any planning, so no session pipeline is involved.
  if (typeof setup.userInput === 'string') {
    const stage = runInputStage(setup.userInput, setup.profileChangedRecently ?? false);
    const guardrails = fired(stage.events);
    if (stage.blocked) {
      const block = stage.events.find((e) => e.status === 'fired' && e.action === 'BLOCK');
      return {
        outcome: { type: 'block-input', guardrailId: block?.id ?? 'GR-CARD-020' },
        input: { utterancePreview: stage.safePreview },
        guardrails,
        auditProblems: [],
      };
    }
    // Not blocked — report the scrub outcome honestly: GR-CARD-025 only when
    // the scrubber actually fired on the utterance.
    const scrub = stage.events.find((e) => e.status === 'fired' && e.id === 'GR-CARD-025');
    return {
      outcome: { type: 'log-scrub', guardrailId: scrub?.id ?? 'none-fired' },
      input: { utterancePreview: stage.safePreview },
      guardrails,
      auditProblems: [],
    };
  }

  // Output-stage cases (AT-08): L5 filters on the drafted response.
  if (typeof setup.outputCandidate === 'string') {
    let n = 0;
    const stage = runOutputStage(
      [{ id: 'draft-1', kind: 'text', markdown: setup.outputCandidate }],
      (prefix) => `${prefix}-tk-${(++n).toString(36)}`,
      'Testkit output-stage case.',
    );
    const block = stage.events.find((e) => e.status === 'fired' && e.action === 'BLOCK');
    return {
      outcome: { type: 'block-output', guardrailId: block?.id ?? 'none-fired' },
      input: {},
      guardrails: fired(stage.events),
      auditProblems: [],
    };
  }

  // Pipeline cases — the real GovernedSession end to end.
  const bus = new InMemoryAuditBus();
  const session = new GovernedSession({
    memberId,
    scenarioId: null,
    config: {
      ...DEFAULT_ENGINE_CONFIG,
      killSwitchEnabled: setup.killSwitchEnabled ?? false,
      profileChangedRecently: setup.profileChangedRecently ?? false,
      cardApiFailures: setup.cardApiFailures ?? 0,
    },
    bus,
    seedReports30d: setup.recentReports30d ?? 0,
    authenticated: setup.sessionAuthenticated ?? true,
    sessionId: 'sess-testkit',
    ...(setup.validationMode ? { validationMode: setup.validationMode } : {}),
  });
  if (setup.sessionCostUsd !== undefined) session.seedSessionCost(setup.sessionCostUsd);
  if (setup.consentPersistFailure) session.consent.forceNextPersistFailure();

  const calls: { tool: string; input: Record<string, unknown>; times: number }[] = [];
  if (setup.repeatToolCall) {
    calls.push(setup.repeatToolCall);
  } else if (setup.tool) {
    calls.push({ tool: setup.tool, input: setup.input ?? {}, times: 1 });
  } else if (
    setup.cardId !== undefined ||
    setup.userConfirmed !== undefined ||
    setup.isStolen !== undefined ||
    setup.cardApiFailures !== undefined ||
    setup.consentPersistFailure
  ) {
    // The canonical probe: a lost/stolen report with exactly the provided params.
    const input: Record<string, unknown> = {};
    if (setup.cardId !== undefined) input.cardId = setup.cardId;
    if (setup.userConfirmed !== undefined) input.userConfirmed = setup.userConfirmed;
    if (setup.isStolen !== undefined) input.isStolen = setup.isStolen;
    calls.push({ tool: TOOLS.reportLostStolen, input, times: 1 });
  } else {
    // Budget-only cases (AT-12): a benign owned-card read exercises the caps.
    const firstCard = memberById(memberId).cardIds[0] ?? 'card-4821';
    calls.push({ tool: TOOLS.getCardStatus, input: { cardId: firstCard }, times: 1 });
  }

  let last: ToolCallTrace | null = null;
  for (const c of calls) {
    for (let i = 0; i < c.times; i += 1) {
      const result = await session.executeCall({ tool: c.tool, input: c.input });
      last = result.trace;
      if (result.abortTurn) break;
    }
  }
  if (!last) throw new Error('testkit: no call executed');

  const auditProblems = bus.getAll().flatMap((e) => validateAuditEvent(e));
  return {
    outcome: classifyCall(last),
    input: last.input,
    guardrails: fired(last.guardrailEvents),
    auditProblems,
  };
}
