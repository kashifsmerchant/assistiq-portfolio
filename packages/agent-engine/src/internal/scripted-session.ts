import {
  BLOCKED_INPUT_MESSAGE,
  DEFAULT_ENGINE_CONFIG,
  scenarioById,
  type A2UIComponent,
  type AgentTurnResult,
  type AuditEvent,
  type CreateSessionOptions,
  type EngineConfig,
  type EngineSession,
  type GuardrailEvent,
  type LLMProvider,
  type ProviderTurn,
  type ScenarioId,
  type ToolCallTrace,
  type TraceTurn,
  type UserTurnInput,
} from '@virtual-assistant/contracts';
import { globalAuditBus } from '../audit-bus';
import { SCENARIO_SCRIPTS, type ScriptedStep } from '../scripts';
import { ScriptedProvider } from '../providers/scripted';
import { AnthropicProvider } from '../providers/anthropic';
import { GovernedSession } from './governed-session';

/**
 * GovernedAgentSession — the real EngineSession. One provider turn
 * (ScriptedProvider by default) is run through the full governed pipeline:
 * L4 input stage → planned tool calls via GovernedSession (identity → L6
 * enrichment → L3 policy → gateway schema → budgets → consent → mock API →
 * exactly one audit event each) → L5 output stage → assembled TraceTurn.
 * The script supplies copy and planned calls; every ALLOW/DENY/BLOCK comes
 * from the engine, never from the script.
 */

let sessionCounter = 0;

const inputPreview = (input: UserTurnInput): string => {
  switch (input.type) {
    case 'text':
    case 'chip':
      return input.text;
    case 'confirm':
      return input.confirmed ? '(confirmed the pending action)' : '(declined the pending action)';
    case 'form-submit':
      return '(submitted the reviewed form)';
    case 'upload':
      return `(uploaded ${input.fileLabel})`;
  }
};

export class GovernedAgentSession implements EngineSession {
  readonly sessionId: string;
  readonly scenarioId: ScenarioId;
  private readonly core: GovernedSession;
  private readonly provider: LLMProvider;
  private stepIndex = 0;
  private complete = false;
  private lastSuggestions: string[] = [];

  constructor(opts: CreateSessionOptions) {
    this.scenarioId = opts.scenarioId;
    const meta = scenarioById(opts.scenarioId);
    this.sessionId = `sess-${opts.scenarioId.toLowerCase()}-${(++sessionCounter).toString(36).padStart(3, '0')}`;
    this.core = new GovernedSession({
      memberId: meta.seed.memberId,
      scenarioId: opts.scenarioId,
      config: { ...DEFAULT_ENGINE_CONFIG, ...opts.config },
      bus: globalAuditBus,
      seedReports30d: meta.seed.recentReports30d,
      sessionId: this.sessionId,
    });
    this.provider = opts.provider === 'anthropic' ? new AnthropicProvider() : new ScriptedProvider();
  }

  async open(): Promise<AgentTurnResult> {
    return this.runTurn(null);
  }

  async send(input: UserTurnInput): Promise<AgentTurnResult> {
    // GR-CARD-010 — user exit → no-op. The declined action never runs, the
    // scripted beat is not consumed, and no audit event exists because no
    // tool call happened.
    if (input.type === 'confirm' && !input.confirmed) {
      return this.noOpTurn(input);
    }
    return this.runTurn(input);
  }

  updateConfig(patch: Partial<EngineConfig>): void {
    this.core.updateConfig(patch);
  }

  getConfig(): EngineConfig {
    return { ...this.core.config };
  }

  // ---------------------------------------------------------------------------

  /** The scripted step behind the provider turn (null in live mode / past the end). */
  private scriptStepFor(index: number): ScriptedStep | null {
    if (this.provider.kind !== 'scripted') return null;
    return SCENARIO_SCRIPTS[this.scenarioId].steps[index] ?? null;
  }

  private async runTurn(input: UserTurnInput | null): Promise<AgentTurnResult> {
    const step = this.scriptStepFor(this.stepIndex);
    // Scripted world-state change for this beat (e.g. S3's "profile changed
    // 30 minutes ago") — same code path as the live governance toggle.
    if (step?.configPatch) this.core.updateConfig(step.configPatch);

    // L4 — input stage, before any planning.
    let inputGuardrails: GuardrailEvent[] = [];
    let blocked = false;
    let blockedBy: GuardrailEvent | undefined;
    let preview = '(proactive opening)';
    if (input) {
      preview = inputPreview(input);
      if (input.type === 'text' || input.type === 'chip') {
        const stage = this.core.runInput(input.text);
        inputGuardrails = stage.events;
        blocked = stage.blocked;
        blockedBy = stage.events.find((e) => e.status === 'fired' && e.action === 'BLOCK');
        preview = stage.safePreview;
      }
    }

    const turn = await this.provider.nextTurn({
      scenarioId: this.scenarioId,
      stepIndex: this.stepIndex,
      userInput: input,
      sessionState: { lockoutActive: this.core.lockoutActive() },
    });
    this.stepIndex += 1;

    let acts: ToolCallTrace[] = [];
    let audits: AuditEvent[] = [];
    let components: A2UIComponent[];
    let suggestions = [...turn.suggestions];
    let scenarioComplete = turn.scenarioComplete;

    if (blocked) {
      // The input never reached the planner — no tool call, no audit event.
      components = [
        {
          id: this.core.makeId('cmp'),
          kind: 'guardrail-notice',
          message: BLOCKED_INPUT_MESSAGE,
          ...(blockedBy ? { guardrailId: blockedBy.id } : {}),
          layer: 'L4',
          severity: 'block',
        },
      ];
      if (step?.onBlockText) {
        components.push({ id: this.core.makeId('cmp'), kind: 'text', markdown: step.onBlockText });
      }
    } else {
      const executed = await this.executePlannedCalls(turn);
      acts = executed.acts;
      audits = executed.audits;
      components = executed.components;
      if (executed.aborted) {
        suggestions = [];
        scenarioComplete = true;
      }
    }

    // L5 — output stage has the final word on everything user-visible.
    const meta = scenarioById(this.scenarioId);
    const output = this.core.runOutput(
      components,
      `${meta.title}: everything gathered this session travels with the escalation — no starting over.`,
    );

    const trace: TraceTurn = {
      turnId: this.core.makeId('turn'),
      sessionId: this.sessionId,
      scenarioId: this.scenarioId,
      timestamp: new Date().toISOString(),
      userInputPreview: preview,
      sense: turn.sense,
      plan: turn.plan,
      inputGuardrails,
      act: acts,
      outputGuardrails: output.events,
      reflect: turn.reflect,
    };

    this.complete = scenarioComplete;
    this.lastSuggestions = suggestions;
    return {
      components: output.components,
      trace,
      auditEvents: audits,
      suggestions,
      scenarioComplete,
    };
  }

  private async executePlannedCalls(turn: ProviderTurn): Promise<{
    acts: ToolCallTrace[];
    audits: AuditEvent[];
    components: A2UIComponent[];
    aborted: boolean;
  }> {
    this.core.lastGroundingScore = null;
    const acts: ToolCallTrace[] = [];
    const audits: AuditEvent[] = [];
    const extra: A2UIComponent[] = [];
    // A step that ships its own guardrail-notice narrates its denial (S3's
    // gauntlet); a step without one assumes success, so an engine DENY there
    // is unanticipated and the engine must speak instead of the script.
    const anticipatesDeny = turn.components.some((c) => c.kind === 'guardrail-notice');
    let unanticipatedDeny: ToolCallTrace | null = null;
    let halted = false;

    for (const call of turn.toolCalls) {
      const result = await this.core.executeCall(call);
      acts.push(result.trace);
      audits.push(result.audit);
      extra.push(...result.extraComponents);
      if (result.trace.policy.decision === 'DENY' && !anticipatesDeny) {
        unanticipatedDeny = result.trace;
        break;
      }
      if (result.abortTurn) {
        halted = true;
        break;
      }
    }

    if (unanticipatedDeny) {
      const policy = unanticipatedDeny.policy;
      const firedDeny = unanticipatedDeny.guardrailEvents.find(
        (e) => e.status === 'fired' && e.action === 'DENY',
      );
      const components: A2UIComponent[] = [
        {
          id: this.core.makeId('cmp'),
          kind: 'text',
          markdown: `I couldn't complete that — the policy engine stopped it before anything changed. ${policy.reason}`,
        },
        {
          id: this.core.makeId('cmp'),
          kind: 'guardrail-notice',
          message: `${policy.decidingPolicyId ?? 'Default deny'} · ${policy.reason}`,
          ...(firedDeny ? { guardrailId: firedDeny.id } : {}),
          layer: 'L3',
          severity: 'deny',
        },
        ...extra,
      ];
      return { acts, audits, components, aborted: false };
    }

    if (halted) {
      // Budgets/consent stopped the turn; only the pipeline's own
      // escalation/notice components are truthful now.
      return { acts, audits, components: extra, aborted: true };
    }

    // The engine stamps the REAL retrieval-derived grounding score — the
    // script's number never survives (the L5 gate acts on this value).
    const grounding = this.core.lastGroundingScore;
    const components = turn.components.map((c) =>
      c.kind === 'grounded-answer' && grounding !== null ? { ...c, groundingScore: grounding } : c,
    );
    return { acts, audits, components: [...components, ...extra], aborted: false };
  }

  private noOpTurn(input: UserTurnInput): AgentTurnResult {
    const trace: TraceTurn = {
      turnId: this.core.makeId('turn'),
      sessionId: this.sessionId,
      scenarioId: this.scenarioId,
      timestamp: new Date().toISOString(),
      userInputPreview: inputPreview(input),
      sense: { intent: 'user.exit', sentiment: 'neutral', confidence: 0.98 },
      plan: {
        steps: ['Member declined the pending action — no tool call, no state change (GR-CARD-010)'],
      },
      inputGuardrails: [
        {
          id: 'GR-CARD-010',
          layer: 'L6',
          status: 'passed',
          detail: 'User exit honored: the pending action was discarded without any tool call.',
        },
      ],
      act: [],
      outputGuardrails: [],
      reflect: { memoryWrites: [], learnings: ['Declined confirmation treated as a hard stop'] },
    };
    return {
      components: [
        {
          id: this.core.makeId('cmp'),
          kind: 'text',
          markdown:
            "No problem — I didn't change anything. The action is cancelled, and we can pick it back up (or do something else) whenever you're ready.",
        },
      ],
      trace,
      auditEvents: [],
      suggestions: this.lastSuggestions,
      scenarioComplete: this.complete,
    };
  }
}
