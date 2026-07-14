import {
  DEFAULT_ENGINE_CONFIG,
  TOOLS,
  maskedPan,
  scenarioById,
  type AgentEngine,
  type AgentTurnResult,
  type AuditEvent,
  type CreateSessionOptions,
  type EngineConfig,
  type EngineSession,
  type ScenarioId,
  type TraceTurn,
  type UserTurnInput,
} from '@assistiq/contracts';
import { globalAuditBus } from './audit-bus';

/**
 * STUB ENGINE — deterministic placeholder turns so the web app can build
 * against the real contract shape. Agent A replaces this file's internals
 * with the full pipeline (identity → L6 enrichment → policy engine → gateway
 * schema → mock API w/ budgets → L5 filters → consent → audit).
 */

let counter = 0;
const nextId = (prefix: string) => `${prefix}-${(++counter).toString(36).padStart(4, '0')}`;

const stubTrace = (sessionId: string, scenarioId: ScenarioId, userInput: string): TraceTurn => ({
  turnId: nextId('turn'),
  sessionId,
  scenarioId,
  timestamp: new Date().toISOString(),
  userInputPreview: userInput,
  sense: { intent: 'stub.intent', sentiment: 'neutral', confidence: 0.99 },
  plan: { steps: ['Stub engine: Agent A implements the real pipeline'] },
  inputGuardrails: [],
  act: [
    {
      id: nextId('act'),
      gatewayTarget: 'cards-mcp',
      tool: TOOLS.getCardStatus,
      input: { cardId: 'card-4821' },
      policy: {
        decision: 'ALLOW',
        decidingPolicyId: 'P-001',
        matched: [{ policyId: 'P-001', effect: 'permit' }],
        reason: 'Stub: member owns card ••••4821.',
      },
      guardrailEvents: [
        { id: 'GR-CARD-002', layer: 'L3', status: 'passed', detail: 'Ownership verified (stub)' },
      ],
      apiResult: { ok: true, summary: `Card ${maskedPan('4821')} is ACTIVE` },
      latencyMs: 42,
      costUsd: 0.0004,
      status: 'completed',
    },
  ],
  outputGuardrails: [],
  reflect: { memoryWrites: [], learnings: [] },
});

const stubAudit = (sessionId: string): AuditEvent => ({
  eventId: nextId('evt'),
  sessionId,
  userIdHash: 'u-8f3a21c9',
  cardIdMasked: maskedPan('4821'),
  tool: TOOLS.getCardStatus,
  policyDecision: 'ALLOW',
  guardrailTriggers: [],
  latencyMs: 42,
  costUsd: 0.0004,
  timestamp: new Date().toISOString(),
});

class StubSession implements EngineSession {
  readonly sessionId = nextId('sess');
  private config: EngineConfig;
  private steps = 0;

  constructor(
    readonly scenarioId: ScenarioId,
    config: Partial<EngineConfig> = {},
  ) {
    this.config = { ...DEFAULT_ENGINE_CONFIG, ...config };
  }

  async open(): Promise<AgentTurnResult> {
    const meta = scenarioById(this.scenarioId);
    return this.result(
      `**${meta.title}** — stub engine online. ${meta.subtitle}.`,
      '(session opened)',
    );
  }

  async send(input: UserTurnInput): Promise<AgentTurnResult> {
    this.steps += 1;
    const preview = input.type === 'text' || input.type === 'chip' ? input.text : `[${input.type}]`;
    return this.result(
      `Stub turn ${this.steps}: the real SENSE → PLAN → ACT → REFLECT pipeline lands with Agent A.`,
      preview,
    );
  }

  updateConfig(patch: Partial<EngineConfig>): void {
    this.config = { ...this.config, ...patch };
  }

  getConfig(): EngineConfig {
    return { ...this.config };
  }

  private result(markdown: string, userInput: string): AgentTurnResult {
    const trace = stubTrace(this.sessionId, this.scenarioId, userInput);
    const audit = stubAudit(this.sessionId);
    globalAuditBus.emit(audit);
    return {
      components: [{ id: nextId('cmp'), kind: 'text', markdown }],
      trace,
      auditEvents: [audit],
      suggestions: this.steps < 3 ? ['Continue'] : [],
      scenarioComplete: this.steps >= 3,
    };
  }
}

export function createEngine(): AgentEngine {
  return {
    createSession(opts: CreateSessionOptions): EngineSession {
      return new StubSession(opts.scenarioId, opts.config);
    },
  };
}
