import type { GatewayTarget, GuardrailId, LayerId, PolicyId, ScenarioId, ToolId } from './ids';
import type { PolicyDecision } from './audit';

/**
 * Agent Trace — the "Governance X-Ray". One TraceTurn per agent turn,
 * rendering the SENSE → PLAN → ACT → REFLECT loop with live policy and
 * guardrail outcomes.
 */

export type Sentiment = 'positive' | 'neutral' | 'concerned' | 'frustrated' | 'distressed';

export interface SenseStage {
  intent: string;
  sentiment: Sentiment;
  confidence: number; // 0..1
}

export interface PlanStage {
  steps: string[];
}

export interface GuardrailEvent {
  id: GuardrailId;
  layer: LayerId;
  status: 'passed' | 'fired';
  /** Present when fired. */
  action?: 'MASK' | 'BLOCK' | 'DENY' | 'HALT' | 'ESCALATE' | 'LOG';
  detail: string;
}

export interface PolicyEvaluation {
  decision: PolicyDecision;
  /** The policy that decided the outcome (forbid winner, or first matching permit); null on default-deny. */
  decidingPolicyId: PolicyId | null;
  matched: { policyId: PolicyId; effect: 'permit' | 'forbid' }[];
  /** Plain-English reason shown in the trace and console. */
  reason: string;
}

export interface ToolCallTrace {
  id: string;
  gatewayTarget: GatewayTarget;
  tool: ToolId;
  /** Display-safe (already scrubbed) input params. */
  input: Record<string, unknown>;
  policy: PolicyEvaluation;
  guardrailEvents: GuardrailEvent[];
  apiResult?: { ok: boolean; summary: string; retries?: number };
  latencyMs: number;
  costUsd: number;
  status: 'completed' | 'denied' | 'halted' | 'error';
}

export interface ReflectStage {
  memoryWrites: string[];
  learnings: string[];
}

export interface TraceTurn {
  turnId: string;
  sessionId: string;
  scenarioId: ScenarioId | null;
  timestamp: string;
  userInputPreview: string;
  sense: SenseStage;
  plan: PlanStage;
  /** L4 events evaluated on the user input, before the model sees it. */
  inputGuardrails: GuardrailEvent[];
  act: ToolCallTrace[];
  /** L5 events evaluated on the outgoing response. */
  outputGuardrails: GuardrailEvent[];
  reflect: ReflectStage;
}
