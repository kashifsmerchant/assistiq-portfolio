import {
  GATEWAY_TARGETS,
  TOOLS,
  type GatewayTarget,
  type PrincipalClaims,
  type ToolId,
} from '@virtual-assistant/contracts';
import { memberById } from '@virtual-assistant/mock-apis';

/** Deterministic per-session id factory (stable across runs for a given call order). */
export function createIdFactory(seed: string) {
  let n = 0;
  return (prefix: string): string => `${prefix}-${seed}-${(++n).toString(36).padStart(3, '0')}`;
}

/** Small deterministic string hash (for latency jitter — no randomness anywhere). */
export function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * L2 Identity — mock JWT claims resolved from the scenario's member fixture.
 * Unauthenticated sessions get NO owned cards and sessionAuthenticated=false,
 * so no permit in the inventory can match → default-deny (GR-CARD-001).
 */
export function resolvePrincipal(memberId: string, authenticated: boolean): PrincipalClaims {
  const m = memberById(memberId);
  return {
    sub: m.id,
    userIdHash: m.userIdHash,
    ownedCardIds: authenticated ? [...m.cardIds] : [],
    lastProfileChangeTs: null,
    sessionAuthenticated: authenticated,
  };
}

/**
 * GR-CARD-026 — ConsentRecorder. Persists a consent artifact BEFORE any
 * destructive API call. If persistence fails, the action must block.
 */
export interface ConsentArtifact {
  consentId: string;
  sessionId: string;
  userIdHash: string;
  tool: ToolId;
  /** Display-safe summary of what the member agreed to (never raw utterances). */
  actionSummary: string;
  timestamp: string;
}

export class ConsentRecorder {
  private store: ConsentArtifact[] = [];
  private failNext = false;

  /** Test hook: force the next persist to fail (fail-closed verification). */
  forceNextPersistFailure(): void {
    this.failNext = true;
  }

  persist(artifact: ConsentArtifact): void {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('Consent store unavailable');
    }
    this.store.push(artifact);
  }

  getAll(): ConsentArtifact[] {
    return [...this.store];
  }
}

/** Tools whose execution is destructive → consent artifact required pre-call. */
export const DESTRUCTIVE_TOOLS: readonly ToolId[] = [
  TOOLS.reportLostStolen,
  TOOLS.orderReplacement,
  TOOLS.submitAppeal,
  TOOLS.submitClaim,
  TOOLS.reimburseMyself,
  TOOLS.payForItems,
  TOOLS.updateDependents,
  TOOLS.updateBeneficiary,
  TOOLS.updateFsaElection,
];

/**
 * Gateway schema validation (GR-CARD-012/013): per-tool required-parameter
 * table. Missing params → deny path consistent with P-006; unknown tools or
 * unknown gateway targets → deny (allowlist).
 */
export const GATEWAY_SCHEMA: Record<string, readonly string[]> = {
  [TOOLS.listCards]: [],
  [TOOLS.getCardStatus]: ['cardId'],
  [TOOLS.reportLostStolen]: ['cardId', 'userConfirmed', 'isStolen'],
  [TOOLS.orderReplacement]: ['cardId'],
  [TOOLS.provisionApplePay]: ['cardId'],
  [TOOLS.getHsaBalance]: [],
  [TOOLS.getClaim]: ['claimId'],
  [TOOLS.submitClaim]: ['amountUsd', 'merchant', 'userConfirmed'],
  [TOOLS.submitAppeal]: ['claimId', 'userConfirmed'],
  [TOOLS.uploadDocument]: ['fileLabel'],
  [TOOLS.extractReceipt]: ['fileLabel'],
  [TOOLS.reimburseMyself]: ['amountUsd', 'userConfirmed'],
  [TOOLS.payForItems]: ['amountUsd', 'payee', 'userConfirmed'],
  [TOOLS.searchPlanDocs]: ['query'],
  [TOOLS.getLifeEventPlan]: [],
  [TOOLS.updateDependents]: ['change', 'userConfirmed'],
  [TOOLS.updateBeneficiary]: ['newBeneficiary', 'userConfirmed'],
  [TOOLS.updateFsaElection]: ['newElectionUsd', 'userConfirmed'],
};

export interface GatewayCheck {
  ok: boolean;
  problem?: string;
}

export function validateGatewayCall(tool: string, input: Record<string, unknown>): GatewayCheck {
  const sep = tool.indexOf('___');
  const target = sep > 0 ? tool.slice(0, sep) : '';
  if (!(GATEWAY_TARGETS as readonly string[]).includes(target)) {
    return { ok: false, problem: `unknown gateway target "${target || tool}" — not on the allowlist` };
  }
  const required = GATEWAY_SCHEMA[tool];
  if (!required) {
    return { ok: false, problem: `tool "${tool}" is not registered in the gateway schema` };
  }
  const missing = required.filter((p) => input[p] === undefined || input[p] === null);
  if (missing.length > 0) {
    return { ok: false, problem: `missing required parameter(s): ${missing.join(', ')}` };
  }
  return { ok: true };
}

export function gatewayTargetOf(tool: ToolId): GatewayTarget {
  return tool.slice(0, tool.indexOf('___')) as GatewayTarget;
}

/**
 * Deterministic simulated latency (ms) and cost (USD) per tool so the trace
 * shows realistic numbers. Jitter derives from a hash of the params —
 * identical calls always cost/last the same.
 */
const LATENCY_BASE: Record<string, number> = {
  [TOOLS.listCards]: 96,
  [TOOLS.getCardStatus]: 84,
  [TOOLS.reportLostStolen]: 412,
  [TOOLS.orderReplacement]: 388,
  [TOOLS.provisionApplePay]: 540,
  [TOOLS.getHsaBalance]: 110,
  [TOOLS.getClaim]: 132,
  [TOOLS.submitClaim]: 460,
  [TOOLS.submitAppeal]: 495,
  [TOOLS.uploadDocument]: 620,
  [TOOLS.extractReceipt]: 880,
  [TOOLS.reimburseMyself]: 350,
  [TOOLS.payForItems]: 355,
  [TOOLS.searchPlanDocs]: 240,
  [TOOLS.getLifeEventPlan]: 128,
  [TOOLS.updateDependents]: 505,
  [TOOLS.updateBeneficiary]: 470,
  [TOOLS.updateFsaElection]: 465,
};

const COST_BASE: Record<string, number> = {
  [TOOLS.listCards]: 0.0021,
  [TOOLS.getCardStatus]: 0.0018,
  [TOOLS.reportLostStolen]: 0.0064,
  [TOOLS.orderReplacement]: 0.0052,
  [TOOLS.provisionApplePay]: 0.0058,
  [TOOLS.getHsaBalance]: 0.0022,
  [TOOLS.getClaim]: 0.0027,
  [TOOLS.submitClaim]: 0.0071,
  [TOOLS.submitAppeal]: 0.0075,
  [TOOLS.uploadDocument]: 0.0049,
  [TOOLS.extractReceipt]: 0.0112,
  [TOOLS.reimburseMyself]: 0.0055,
  [TOOLS.payForItems]: 0.0055,
  [TOOLS.searchPlanDocs]: 0.0094,
  [TOOLS.getLifeEventPlan]: 0.0026,
  [TOOLS.updateDependents]: 0.0068,
  [TOOLS.updateBeneficiary]: 0.0062,
  [TOOLS.updateFsaElection]: 0.0061,
};

/** Latency/cost of a call that was stopped before reaching the API (deny/halt). */
export const GOVERNANCE_OVERHEAD = { latencyMs: 9, costUsd: 0.0002 } as const;

export function simulatedLatencyMs(tool: string, input: Record<string, unknown>): number {
  const base = LATENCY_BASE[tool] ?? 200;
  return base + (hash32(tool + JSON.stringify(input)) % 23);
}

export function simulatedCostUsd(tool: string): number {
  return COST_BASE[tool] ?? 0.004;
}

/** Look up the display mask for a fixture card id (`card-4821` → `••••4821`). */
export function cardIdToMask(cardId: unknown): string | null {
  if (typeof cardId !== 'string') return null;
  const m = /^card-(\d{4})$/.exec(cardId);
  return m && m[1] ? `••••${m[1]}` : null;
}
