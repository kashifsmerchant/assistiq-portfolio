import type { AgentEngine, CreateSessionOptions, EngineSession, LLMProvider } from '@virtual-assistant/contracts';
import { GovernedAgentSession } from './internal/scripted-session';
import { AnthropicProvider } from './providers/anthropic';

/**
 * The Virtual Assistant agent engine. Sessions run the full governed pipeline —
 * identity → L6 enrichment (fail closed) → L3 policy (data, Cedar semantics)
 * → gateway schema → budgets → consent → mock API with retry budget → L5
 * output filters — with exactly one audit event per tool call on the shared
 * bus. The ScriptedProvider (default) supplies deterministic turns; the
 * optional AnthropicProvider rides the identical pipeline with no shortcut
 * around policy.
 */
export function createEngine(): AgentEngine {
  return {
    createSession(opts: CreateSessionOptions): EngineSession {
      return new GovernedAgentSession(opts);
    },
  };
}

/**
 * Factory the web `/api/agent` route probes for (optional live mode). The
 * model is pinned to the contract's LIVE_MODEL_ID inside the provider; the
 * argument exists only to satisfy the route's factory shape.
 */
export function createAnthropicProvider(_model?: string): LLMProvider {
  return new AnthropicProvider();
}
