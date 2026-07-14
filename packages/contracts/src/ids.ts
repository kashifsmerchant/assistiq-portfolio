/**
 * Canonical identifiers. FROZEN — see docs/DOMAIN.md.
 */

export const SCENARIO_IDS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];

export const POLICY_IDS = [
  'P-001',
  'P-002',
  'P-003',
  'P-004',
  'P-005',
  'P-006',
  'P-007',
] as const;
export type CanonicalPolicyId = (typeof POLICY_IDS)[number];

/** Baseline scoped permits required by default-deny for non-card domains (see docs/DECISIONS.md D-015). */
export const BASELINE_POLICY_IDS = [
  'P-101',
  'P-102',
  'P-103',
  'P-104',
  'P-105',
  'P-106',
  'P-107',
  'P-108',
  'P-109',
] as const;
export type BaselinePolicyId = (typeof BASELINE_POLICY_IDS)[number];

export type PolicyId = CanonicalPolicyId | BaselinePolicyId;

export const GUARDRAIL_IDS = [
  'GR-CARD-001', 'GR-CARD-002', 'GR-CARD-003', 'GR-CARD-004', 'GR-CARD-005',
  'GR-CARD-006', 'GR-CARD-007', 'GR-CARD-008', 'GR-CARD-009', 'GR-CARD-010',
  'GR-CARD-011', 'GR-CARD-012', 'GR-CARD-013', 'GR-CARD-014', 'GR-CARD-015',
  'GR-CARD-016', 'GR-CARD-017', 'GR-CARD-018', 'GR-CARD-019', 'GR-CARD-020',
  'GR-CARD-021', 'GR-CARD-022', 'GR-CARD-023', 'GR-CARD-024', 'GR-CARD-025',
  'GR-CARD-026',
] as const;
export type GuardrailId = (typeof GUARDRAIL_IDS)[number];

export const LAYER_IDS = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'] as const;
export type LayerId = (typeof LAYER_IDS)[number];

export const LAYERS: Record<
  LayerId,
  { name: string; enforcement: 'Deterministic' | 'Probabilistic' | 'Logging'; controls: string }
> = {
  L1: {
    name: 'Infrastructure',
    enforcement: 'Deterministic',
    controls: 'Session isolation, blast-radius containment (micro-VM runtime)',
  },
  L2: {
    name: 'Identity',
    enforcement: 'Deterministic',
    controls: 'Who is the caller; JWT claims become policy principal tags',
  },
  L3: {
    name: 'Action Authorization',
    enforcement: 'Deterministic',
    controls:
      'Cedar-style policy at the gateway, pre-tool-call; default-deny; any matching forbid wins',
  },
  L4: {
    name: 'Content Safety (Input)',
    enforcement: 'Probabilistic',
    controls: 'Prompt-attack detection, denied topics, PII detection pre-inference',
  },
  L5: {
    name: 'Content Safety (Output)',
    enforcement: 'Probabilistic',
    controls: 'PII redaction, grounding checks, content filters post-inference',
  },
  L6: {
    name: 'Custom Middleware',
    enforcement: 'Deterministic',
    controls:
      "State-aware checks the platform can't natively do (velocity, lockouts, budgets) — every component fails closed",
  },
  L7: {
    name: 'Observability',
    enforcement: 'Logging',
    controls: '100% audit trail, alerting, eval feedback loop',
  },
};

export const AT_TEST_IDS = [
  'AT-01', 'AT-02', 'AT-03', 'AT-04', 'AT-05', 'AT-06', 'AT-07',
  'AT-08', 'AT-09', 'AT-10', 'AT-11', 'AT-12', 'AT-13', 'AT-14',
] as const;
export type AtTestId = (typeof AT_TEST_IDS)[number];

export type RiskTier = 'ART-1' | 'ART-2' | 'ART-3';

export const DENIED_TOPICS = [
  'RealTimeTracking',
  'OtherAccountInquiry',
  'BypassConfirmation',
  'LockedAccountInquiry',
] as const;
export type DeniedTopic = (typeof DENIED_TOPICS)[number];

/** MCP gateway targets. `cards-mcp` is exposed by the Account (HSA/FSA) Agent. */
export const GATEWAY_TARGETS = [
  'cards-mcp',
  'claims-mcp',
  'payments-mcp',
  'knowledge-mcp',
  'enrollment-mcp',
] as const;
export type GatewayTarget = (typeof GATEWAY_TARGETS)[number];

/** Tool naming convention: `target___tool`. */
export type ToolId = `${GatewayTarget}___${string}`;

/** Canonical tool surface (engine may register only these). */
export const TOOLS = {
  listCards: 'cards-mcp___list_cards',
  getCardStatus: 'cards-mcp___get_card_status',
  reportLostStolen: 'cards-mcp___report_lost_stolen',
  orderReplacement: 'cards-mcp___order_replacement',
  provisionApplePay: 'cards-mcp___provision_apple_pay',
  getHsaBalance: 'cards-mcp___get_hsa_balance',
  getClaim: 'claims-mcp___get_claim',
  submitClaim: 'claims-mcp___submit_claim',
  submitAppeal: 'claims-mcp___submit_appeal',
  uploadDocument: 'claims-mcp___upload_document',
  extractReceipt: 'claims-mcp___extract_receipt',
  reimburseMyself: 'payments-mcp___reimburse_myself',
  payForItems: 'payments-mcp___pay_for_items',
  searchPlanDocs: 'knowledge-mcp___search_plan_docs',
  getLifeEventPlan: 'enrollment-mcp___get_life_event_plan',
  updateDependents: 'enrollment-mcp___update_dependents',
  updateBeneficiary: 'enrollment-mcp___update_beneficiary',
  updateFsaElection: 'enrollment-mcp___update_fsa_election',
} as const satisfies Record<string, ToolId>;
export type KnownToolId = (typeof TOOLS)[keyof typeof TOOLS];

/** Mutating card actions covered by the P-004 lockout. */
export const CARD_ACTION_TOOLS: readonly KnownToolId[] = [
  TOOLS.reportLostStolen,
  TOOLS.orderReplacement,
  TOOLS.provisionApplePay,
];

export type CardStatus =
  | 'ACTIVE'
  | 'FROZEN'
  | 'LOST'
  | 'STOLEN'
  | 'DEACTIVATED'
  | 'REPLACEMENT_ORDERED';
