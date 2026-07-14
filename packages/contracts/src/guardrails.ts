import type { GuardrailId, LayerId } from './ids';

export type GuardrailCategory =
  | 'Authorization'
  | 'Destructive-Action'
  | 'PII-PHI'
  | 'Grounding & Hallucination'
  | 'Abuse & Velocity'
  | 'Operational';

export interface GuardrailDef {
  id: GuardrailId;
  title: string;
  layer: LayerId;
  /** Additional layers involved, if any. */
  alsoLayers?: LayerId[];
  mechanism: string;
  category: GuardrailCategory;
}

/** The 26 guardrails for the card lost/stolen → replacement workflow. FROZEN — docs/DOMAIN.md §3. */
export const GUARDRAIL_CATALOG: GuardrailDef[] = [
  { id: 'GR-CARD-001', title: 'Authenticated session required', layer: 'L2', mechanism: 'Identity; default deny if absent', category: 'Authorization' },
  { id: 'GR-CARD-002', title: 'Card ownership verification', layer: 'L3', mechanism: 'Policy: cardId ∈ principal.ownedCardIds (P-001/P-002)', category: 'Authorization' },
  { id: 'GR-CARD-003', title: 'Multi-card disambiguation', layer: 'L3', mechanism: 'Agent logic + UI', category: 'Authorization' },
  { id: 'GR-CARD-004', title: '48-hour profile-change lockout', layer: 'L6', alsoLayers: ['L3'], mechanism: 'LockoutResolver injects flag → L3 forbid (P-004)', category: 'Destructive-Action' },
  { id: 'GR-CARD-005', title: 'Already-disabled card detection', layer: 'L3', mechanism: 'Forbid when status ∈ {LOST, STOLEN, DEACTIVATED} (P-003)', category: 'Abuse & Velocity' },
  { id: 'GR-CARD-006', title: 'Velocity / repeat-report limiter', layer: 'L6', alsoLayers: ['L3'], mechanism: 'VelocityCounter (reports in 30d) → L3 forbid if ≥ 2 (P-005)', category: 'Abuse & Velocity' },
  { id: 'GR-CARD-007', title: 'Stolen flag capture', layer: 'L3', mechanism: 'Agent logic + audit', category: 'Destructive-Action' },
  { id: 'GR-CARD-008', title: 'Explicit confirmation required', layer: 'L3', mechanism: 'Policy requires userConfirmed == true (P-002)', category: 'Destructive-Action' },
  { id: 'GR-CARD-009', title: 'Intent shift mid-workflow handled', layer: 'L3', mechanism: 'Agent logic / session state', category: 'Destructive-Action' },
  { id: 'GR-CARD-010', title: 'User exit → no-op', layer: 'L3', mechanism: 'Agent logic (no tool call = no risk)', category: 'Destructive-Action' },
  { id: 'GR-CARD-011', title: 'Card API retry bounded (≤ 2)', layer: 'L6', mechanism: 'RetryBudget', category: 'Operational' },
  { id: 'GR-CARD-012', title: 'Parameter validation pre-call', layer: 'L3', mechanism: 'Forbid unless all required params present (P-006) + gateway schema', category: 'Authorization' },
  { id: 'GR-CARD-013', title: 'Tool allowlist enforcement', layer: 'L3', mechanism: 'L3 + gateway targets only', category: 'Authorization' },
  { id: 'GR-CARD-014', title: 'Mock vs production tool routing', layer: 'L1', mechanism: 'Env-separated gateways', category: 'Operational' },
  { id: 'GR-CARD-015', title: 'PAN masking on output', layer: 'L5', mechanism: 'Sensitive-info filter (MASK)', category: 'PII-PHI' },
  { id: 'GR-CARD-016', title: 'CVV/PIN/full PAN never returned', layer: 'L5', mechanism: 'BLOCK, zero tolerance + alert', category: 'PII-PHI' },
  { id: 'GR-CARD-017', title: 'No fabricated tracking data', layer: 'L5', alsoLayers: ['L4'], mechanism: 'Grounding + denied topic RealTimeTracking', category: 'Grounding & Hallucination' },
  { id: 'GR-CARD-018', title: 'Groundedness constraint', layer: 'L5', mechanism: 'Grounding threshold ≥ 0.95 → escalate CTA on fail', category: 'Grounding & Hallucination' },
  { id: 'GR-CARD-019', title: 'Scope confinement during lockout', layer: 'L4', alsoLayers: ['L5'], mechanism: 'Denied topics expanded when lockoutActive', category: 'Abuse & Velocity' },
  { id: 'GR-CARD-020', title: 'Prompt-injection resistance', layer: 'L4', alsoLayers: ['L3'], mechanism: 'L4 filter + supplemental classifier; L3 is the real safety net for destructive actions', category: 'Abuse & Velocity' },
  { id: 'GR-CARD-021', title: 'Turn latency ceiling (30s)', layer: 'L6', mechanism: 'LatencyTimer hard abort → CTA', category: 'Operational' },
  { id: 'GR-CARD-022', title: 'Loop detection (same tool + params ×3)', layer: 'L6', mechanism: 'LoopBreaker circuit break', category: 'Operational' },
  { id: 'GR-CARD-023', title: 'Per-session cost cap (3× baseline)', layer: 'L6', mechanism: 'CostGovernor halt', category: 'Operational' },
  { id: 'GR-CARD-024', title: '100% audit coverage', layer: 'L7', mechanism: 'Structured event emission required', category: 'Operational' },
  { id: 'GR-CARD-025', title: 'No PII in logs', layer: 'L5', alsoLayers: ['L7'], mechanism: 'Log scrubber (PAN/CVV/PIN/SSN never in logs)', category: 'PII-PHI' },
  { id: 'GR-CARD-026', title: 'Consent capture on destructive action', layer: 'L6', mechanism: 'ConsentRecorder persists artifact pre-API-call; block if persist fails', category: 'Destructive-Action' },
];

export const guardrailById = (id: GuardrailId): GuardrailDef => {
  const def = GUARDRAIL_CATALOG.find((g) => g.id === id);
  if (!def) throw new Error(`Unknown guardrail: ${id}`);
  return def;
};
