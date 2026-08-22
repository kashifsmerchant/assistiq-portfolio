/**
 * @virtual-assistant/agent-engine — public surface.
 *
 * `createEngine` builds governed sessions (scripted by default, optional
 * Anthropic live mode) over the full L1–L7 pipeline; `runAtCase` is the eval
 * testkit that drives the same pipeline case-by-case; the audit bus is the
 * shared trail the web console and evals read.
 */
export { InMemoryAuditBus, globalAuditBus } from './audit-bus';
export { createEngine, createAnthropicProvider } from './engine';
export { runAtCase, type AtCaseSetup, type AtCaseOutcome, type AtCaseResult } from './testkit';
export { SCENARIO_SCRIPTS, type ScenarioScript, type ScriptedStep } from './scripts';
export {
  ENGINE_POLICY_ADDENDUM,
  EFFECTIVE_POLICY_INVENTORY,
  evaluatePolicies,
} from './internal/policy-engine';
