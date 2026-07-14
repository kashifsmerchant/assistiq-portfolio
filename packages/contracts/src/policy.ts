import type { PolicyId, ToolId } from './ids';

/**
 * Policy-as-code, as DATA. A tiny Cedar-semantics model: the engine evaluates
 * these objects generically (any matching forbid → DENY; else ≥1 matching
 * permit → ALLOW; else DENY). The governance console renders the very same
 * objects (cedarSource + plainEnglish), so what you see is what runs.
 */

/** Dotted attribute path into the evaluation context, e.g. `principal.ownedCardIds`, `input.cardId`. */
export type AttrPath = string;

export type PolicyCondition =
  /** attr (array) contains the value at another path. */
  | { op: 'containsFrom'; attr: AttrPath; from: AttrPath }
  | { op: 'eq'; attr: AttrPath; value: string | number | boolean }
  | { op: 'in'; attr: AttrPath; values: (string | number)[] }
  | { op: 'gte'; attr: AttrPath; value: number }
  /** All listed attrs must be present (defined, non-null). */
  | { op: 'present'; attrs: AttrPath[] }
  /** Matches when ANY of the listed attrs is missing. */
  | { op: 'missingAny'; attrs: AttrPath[] }
  | { op: 'always' };

export interface PolicyDef {
  id: PolicyId;
  effect: 'permit' | 'forbid';
  /** Tools this policy applies to. */
  tools: ToolId[];
  /** ANDed conditions; a policy "matches" when tool applies AND all conditions hold. */
  conditions: PolicyCondition[];
  /** P-007 ships disabled; toggled via the governance console kill switch. */
  enabled: boolean;
  /** Rollout story: enforce (default) vs log-only (shadow). */
  validationMode: 'enforce' | 'log-only';
  plainEnglish: string;
  cedarSource: string;
  /** True for P-001…P-007 (the canonical card-workflow inventory). */
  canonical: boolean;
}

export interface PrincipalClaims {
  /** Subject — synthetic member id, never a real identity. */
  sub: string;
  userIdHash: string;
  ownedCardIds: string[];
  lastProfileChangeTs: string | null;
  sessionAuthenticated: boolean;
}

/**
 * Context evaluated by the policy engine. L6 middleware enriches `input`
 * (cardStatus, recentReports30d, profileChangedWithin48h) BEFORE evaluation;
 * enrichment failure fails closed to the most-restrictive value.
 */
export interface PolicyContext {
  principal: PrincipalClaims;
  tool: ToolId;
  input: Record<string, unknown>;
}
