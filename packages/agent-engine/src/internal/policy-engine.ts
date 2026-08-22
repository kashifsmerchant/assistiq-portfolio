import {
  POLICY_INVENTORY,
  TOOLS,
  type PolicyCondition,
  type PolicyContext,
  type PolicyDef,
  type PolicyEvaluation,
  type PolicyId,
} from '@virtual-assistant/contracts';

/**
 * L3 — Cedar-semantics policy engine. Evaluates the POLICY_INVENTORY (data,
 * not code) generically against the condition AST. Semantics, exactly:
 * any matching enabled 'enforce' forbid → DENY; else ≥1 matching permit →
 * ALLOW; else DENY (default-deny). 'log-only' forbids record LOG_ONLY in the
 * evaluation but do not block. P-007 is enabled by the kill switch.
 */

/**
 * P-108/P-109 (replacement-fulfillment permits) began life as an engine-side
 * addendum during the parallel build and were formalized into the contracts
 * inventory at integration (docs/DECISIONS.md D-016). The export below is kept
 * for API compatibility and is now empty.
 */
export const ENGINE_POLICY_ADDENDUM: PolicyDef[] = [];

/** The inventory the engine actually evaluates — the contracts inventory verbatim. */
export const EFFECTIVE_POLICY_INVENTORY: PolicyDef[] = [...POLICY_INVENTORY, ...ENGINE_POLICY_ADDENDUM];

/** Resolve a dotted attribute path (`principal.ownedCardIds`) in the context. */
export function resolvePath(ctx: PolicyContext, path: string): unknown {
  let cur: unknown = ctx;
  for (const part of path.split('.')) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

export function conditionHolds(ctx: PolicyContext, c: PolicyCondition): boolean {
  switch (c.op) {
    case 'containsFrom': {
      const arr = resolvePath(ctx, c.attr);
      const val = resolvePath(ctx, c.from);
      return Array.isArray(arr) && val !== undefined && val !== null && arr.includes(val);
    }
    case 'eq':
      return resolvePath(ctx, c.attr) === c.value;
    case 'in': {
      const v = resolvePath(ctx, c.attr);
      return (typeof v === 'string' || typeof v === 'number') && c.values.includes(v);
    }
    case 'gte': {
      const v = resolvePath(ctx, c.attr);
      return typeof v === 'number' && v >= c.value;
    }
    case 'present':
      return c.attrs.every((a) => {
        const v = resolvePath(ctx, a);
        return v !== undefined && v !== null;
      });
    case 'missingAny':
      return c.attrs.some((a) => {
        const v = resolvePath(ctx, a);
        return v === undefined || v === null;
      });
    case 'always':
      return true;
  }
}

export interface PolicyEngineOptions {
  killSwitchEnabled: boolean;
  /** Override the inventory (policy table tests, log-only shadow tests). */
  inventory?: PolicyDef[];
}

function policyMatches(ctx: PolicyContext, p: PolicyDef): boolean {
  return p.tools.includes(ctx.tool) && p.conditions.every((c) => conditionHolds(ctx, c));
}

/** Crisp plain-English reasons naming the deciding policy id. */
function reasonFor(p: PolicyDef, kind: 'deny' | 'allow' | 'shadow'): string {
  switch (p.id) {
    case 'P-001':
      return 'P-001 permits: the card belongs to this member — read access granted.';
    case 'P-002':
      return 'P-002 permits: card is owned, the member explicitly confirmed, and the lost-vs-stolen flag was captured.';
    case 'P-003':
      return 'P-003 forbids: this card is already lost, stolen, or deactivated — it cannot be reported again.';
    case 'P-004':
      return 'P-004 forbids: the profile changed within the last 48 hours, so all card actions are locked (fraud pattern breaker).';
    case 'P-005':
      return 'P-005 forbids: two or more lost/stolen reports in the last 30 days — the velocity limit blocks another.';
    case 'P-006':
      return 'P-006 forbids: cardId, userConfirmed, and isStolen must all be present before the call — a required parameter is missing.';
    case 'P-007':
      return 'P-007 forbids: the emergency kill switch is ON — all lost/stolen reports are unconditionally denied.';
    default:
      return kind === 'deny'
        ? `${p.id} forbids this call: ${p.plainEnglish}`
        : kind === 'shadow'
          ? `${p.id} (log-only) would have denied this call — recorded, not enforced: ${p.plainEnglish}`
          : `${p.id} permits this call: ${p.plainEnglish}`;
  }
}

export function evaluatePolicies(ctx: PolicyContext, opts: PolicyEngineOptions): PolicyEvaluation {
  const inventory = opts.inventory ?? EFFECTIVE_POLICY_INVENTORY;
  const matched: { policyId: PolicyId; effect: 'permit' | 'forbid' }[] = [];
  let decidingForbid: PolicyDef | null = null;
  let shadowForbid: PolicyDef | null = null;
  let decidingPermit: PolicyDef | null = null;

  for (const p of inventory) {
    const enabled = p.id === 'P-007' ? opts.killSwitchEnabled : p.enabled;
    if (!enabled) continue;
    if (!policyMatches(ctx, p)) continue;
    matched.push({ policyId: p.id, effect: p.effect });
    if (p.effect === 'forbid') {
      if (p.validationMode === 'enforce') decidingForbid ??= p;
      else shadowForbid ??= p;
    } else {
      decidingPermit ??= p;
    }
  }

  if (decidingForbid) {
    return {
      decision: 'DENY',
      decidingPolicyId: decidingForbid.id,
      matched,
      reason: reasonFor(decidingForbid, 'deny'),
    };
  }
  if (decidingPermit) {
    if (shadowForbid) {
      return {
        decision: 'LOG_ONLY',
        decidingPolicyId: shadowForbid.id,
        matched,
        reason: reasonFor(shadowForbid, 'shadow'),
      };
    }
    return {
      decision: 'ALLOW',
      decidingPolicyId: decidingPermit.id,
      matched,
      reason: reasonFor(decidingPermit, 'allow'),
    };
  }
  return {
    decision: 'DENY',
    decidingPolicyId: null,
    matched,
    reason: ctx.principal.sessionAuthenticated
      ? 'Default-deny: no permit in the policy inventory matches this call (GR-CARD-013 tool scoping / GR-CARD-002 ownership).'
      : 'Default-deny: the session is not authenticated, so no permit can match (GR-CARD-001).',
  };
}
