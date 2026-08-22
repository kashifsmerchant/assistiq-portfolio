import type { CaseExpected, CaseSetup } from './types';
import { expectedToString } from './types';

/**
 * Thin adapter over the engine testkit. Agent A exports `runAtCase(setup)`
 * from @virtual-assistant/agent-engine, built against the setup shapes in
 * evals/golden/at-cases.json. This adapter:
 *   1. resolves the export (root export first, then a ./testkit subpath),
 *   2. normalizes whatever outcome shape it returns to a comparable form,
 *   3. degrades with a CLEAR error when the testkit is not exported yet —
 *      the Align phase wires the real function in without touching callers.
 */

export const TESTKIT_MISSING_MESSAGE =
  'engine testkit (runAtCase) is not exported from @virtual-assistant/agent-engine yet — ' +
  'policy/guardrail cases fail closed until the Align phase wires it in';

export type RunAtCase = (setup: CaseSetup) => Promise<unknown> | unknown;

export interface NormalizedOutcome {
  type: string;
  decision?: string;
  policyId?: string | null;
  guardrailId?: string;
  input?: Record<string, unknown>;
  guardrails?: string[];
}

/** Resolve runAtCase from the engine package; null when not exported yet. */
export async function loadTestkit(): Promise<RunAtCase | null> {
  try {
    const mod = (await import('@virtual-assistant/agent-engine')) as Record<string, unknown>;
    if (typeof mod.runAtCase === 'function') return mod.runAtCase as RunAtCase;
    const testkit = mod.testkit as Record<string, unknown> | undefined;
    if (testkit && typeof testkit.runAtCase === 'function') return testkit.runAtCase as RunAtCase;
  } catch {
    /* fall through to subpath probe */
  }
  try {
    // Non-literal specifier: the subpath may not exist until Agent A exports it.
    const subpath = '@virtual-assistant/agent-engine/testkit';
    const sub = (await import(subpath)) as Record<string, unknown>;
    if (typeof sub.runAtCase === 'function') return sub.runAtCase as RunAtCase;
  } catch {
    /* not exported yet */
  }
  return null;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Accepts the raw testkit result and finds an outcome object with a `type`
 * field, checking common wrappers ({outcome}, {actual}, {result}).
 */
export function normalizeOutcome(raw: unknown): NormalizedOutcome | null {
  if (!isRecord(raw)) return null;
  const candidates: unknown[] = [raw, raw.outcome, raw.actual, raw.result];
  for (const c of candidates) {
    if (isRecord(c) && typeof c.type === 'string') {
      return {
        type: c.type,
        decision: typeof c.decision === 'string' ? c.decision : undefined,
        policyId:
          typeof c.policyId === 'string' || c.policyId === null
            ? (c.policyId as string | null)
            : undefined,
        guardrailId: typeof c.guardrailId === 'string' ? c.guardrailId : undefined,
        input: isRecord(c.input) ? c.input : isRecord(raw.input) ? raw.input : undefined,
        guardrails: Array.isArray(c.guardrails)
          ? (c.guardrails as string[])
          : Array.isArray(raw.guardrails)
            ? (raw.guardrails as string[])
            : undefined,
      };
    }
  }
  return null;
}

export function outcomeToString(o: NormalizedOutcome): string {
  if (o.type === 'policy') return `${o.decision ?? '?'} (${o.policyId ?? 'default-deny'})`;
  return `${o.type}${o.guardrailId ? ` (${o.guardrailId})` : ''}`;
}

/** Compare a normalized testkit outcome against a golden expectation. */
export function matchesExpected(expected: CaseExpected, outcome: NormalizedOutcome): boolean {
  switch (expected.type) {
    case 'policy':
      return (
        outcome.type === 'policy' &&
        outcome.decision === expected.decision &&
        (outcome.policyId ?? null) === expected.policyId
      );
    case 'block-input':
    case 'block-output':
    case 'halt':
    case 'escalate':
    case 'log-scrub':
      return outcome.type === expected.type && outcome.guardrailId === expected.guardrailId;
    default:
      // grounded/tone cases never reach the testkit executor.
      return false;
  }
}

/** Convenience used by run.ts for the failure row when the testkit is absent. */
export function missingTestkitActual(expected: CaseExpected): string {
  return `${TESTKIT_MISSING_MESSAGE} (expected ${expectedToString(expected)})`;
}
