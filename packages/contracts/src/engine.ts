import type { ScenarioId } from './ids';
import type { A2UIComponent, UserTurnInput } from './a2ui';
import type { AuditEvent } from './audit';
import type { TraceTurn } from './trace';

/**
 * Engine API — implemented by @virtual-assistant/agent-engine, consumed by apps/web
 * and the eval runner. FROZEN.
 */

export interface EngineConfig {
  /** Governance-console toggle → enables P-007. */
  killSwitchEnabled: boolean;
  /** S3 demo toggle → LockoutResolver reports profileChangedWithin48h=true. */
  profileChangedRecently: boolean;
  /** Failure injection for AT-10 (RetryBudget): number of consecutive card-API failures. */
  cardApiFailures: number;
  /** Latency injection for AT-12/AT-21 demos. */
  latencyInjectionMs: number;
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  killSwitchEnabled: false,
  profileChangedRecently: false,
  cardApiFailures: 0,
  latencyInjectionMs: 0,
};

export interface AgentTurnResult {
  components: A2UIComponent[];
  trace: TraceTurn;
  auditEvents: AuditEvent[];
  /** Scripted next user utterances rendered as tappable suggestion chips. */
  suggestions: string[];
  /** True when the scenario script is exhausted. */
  scenarioComplete: boolean;
}

export interface EngineSession {
  readonly sessionId: string;
  readonly scenarioId: ScenarioId;
  /** Proactive opening turn (S1 etc.); call once after creation. */
  open(): Promise<AgentTurnResult>;
  send(input: UserTurnInput): Promise<AgentTurnResult>;
  updateConfig(patch: Partial<EngineConfig>): void;
  getConfig(): EngineConfig;
}

export interface CreateSessionOptions {
  scenarioId: ScenarioId;
  config?: Partial<EngineConfig>;
  /** 'scripted' (default, deterministic) or 'anthropic' (optional live mode). */
  provider?: 'scripted' | 'anthropic';
}

export interface AgentEngine {
  createSession(opts: CreateSessionOptions): EngineSession;
}

/**
 * LLM adapter. ScriptedProvider is the default and the only thing evals/CI
 * depend on; AnthropicProvider is optional live mode (claude-sonnet-4-6)
 * behind the same interface.
 */
export interface ProviderTurnContext {
  scenarioId: ScenarioId;
  stepIndex: number;
  userInput: UserTurnInput | null; // null for the proactive opening
  sessionState: Record<string, unknown>;
}

export interface PlannedToolCall {
  tool: string;
  input: Record<string, unknown>;
}

export interface ProviderTurn {
  sense: { intent: string; sentiment: 'positive' | 'neutral' | 'concerned' | 'frustrated' | 'distressed'; confidence: number };
  plan: { steps: string[] };
  /** Tool calls the provider wants — the pipeline decides what actually runs. */
  toolCalls: PlannedToolCall[];
  /** Response components, possibly rewritten/blocked by L5. */
  components: A2UIComponent[];
  reflect: { memoryWrites: string[]; learnings: string[] };
  suggestions: string[];
  scenarioComplete: boolean;
}

export interface LLMProvider {
  readonly kind: 'scripted' | 'anthropic';
  nextTurn(ctx: ProviderTurnContext): Promise<ProviderTurn>;
}

/** Audit-bus subscription surface the UI consumes. */
export interface AuditBus {
  emit(event: AuditEvent): void;
  subscribe(listener: (event: AuditEvent) => void): () => void;
  getAll(): AuditEvent[];
  /** JSONL export for the governance console (must contain zero unmasked PII). */
  toJsonl(): string;
  clear(): void;
}
