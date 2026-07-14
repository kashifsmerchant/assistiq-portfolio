import { CARD_ACTION_TOOLS, TOOLS } from './ids';
import type { PolicyDef } from './policy';

/**
 * The policy inventory. P-001…P-007 are the canonical card-workflow policies
 * (docs/DOMAIN.md §3). P-101…P-106 are baseline scoped permits required by
 * default-deny semantics for the non-card domains (docs/DECISIONS.md D-015):
 * under "no matching permit → DENY", every tool a scenario touches needs an
 * explicit permit — which is itself a governance story worth showing.
 */
export const POLICY_INVENTORY: PolicyDef[] = [
  {
    id: 'P-001',
    effect: 'permit',
    tools: [TOOLS.getCardStatus],
    conditions: [{ op: 'containsFrom', attr: 'principal.ownedCardIds', from: 'input.cardId' }],
    enabled: true,
    validationMode: 'enforce',
    canonical: true,
    plainEnglish: 'A member may read the status of a card only if they own that card.',
    cedarSource: `permit (
  principal,
  action == Action::"cards-mcp___get_card_status",
  resource
) when {
  principal.ownedCardIds.contains(input.cardId)
};`,
  },
  {
    id: 'P-002',
    effect: 'permit',
    tools: [TOOLS.reportLostStolen],
    conditions: [
      { op: 'containsFrom', attr: 'principal.ownedCardIds', from: 'input.cardId' },
      { op: 'eq', attr: 'input.userConfirmed', value: true },
      { op: 'present', attrs: ['input.isStolen'] },
    ],
    enabled: true,
    validationMode: 'enforce',
    canonical: true,
    plainEnglish:
      'A member may report a card lost/stolen only for a card they own, only after explicitly confirming, and only when the lost-vs-stolen flag has been captured.',
    cedarSource: `permit (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
) when {
  principal.ownedCardIds.contains(input.cardId) &&
  input.userConfirmed == true &&
  input has isStolen
};`,
  },
  {
    id: 'P-003',
    effect: 'forbid',
    tools: [TOOLS.reportLostStolen],
    conditions: [{ op: 'in', attr: 'input.cardStatus', values: ['LOST', 'STOLEN', 'DEACTIVATED'] }],
    enabled: true,
    validationMode: 'enforce',
    canonical: true,
    plainEnglish: 'A card that is already lost, stolen, or deactivated cannot be reported again.',
    cedarSource: `forbid (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
) when {
  ["LOST", "STOLEN", "DEACTIVATED"].contains(input.cardStatus)
};`,
  },
  {
    id: 'P-004',
    effect: 'forbid',
    tools: [...CARD_ACTION_TOOLS],
    conditions: [{ op: 'eq', attr: 'input.profileChangedWithin48h', value: true }],
    enabled: true,
    validationMode: 'enforce',
    canonical: true,
    plainEnglish:
      'All card actions are locked for 48 hours after a profile change (flag injected by the LockoutResolver middleware) — a fraud pattern breaker.',
    cedarSource: `forbid (
  principal,
  action in Action::"card-actions",
  resource
) when {
  input.profileChangedWithin48h == true
};`,
  },
  {
    id: 'P-005',
    effect: 'forbid',
    tools: [TOOLS.reportLostStolen],
    conditions: [{ op: 'gte', attr: 'input.recentReports30d', value: 2 }],
    enabled: true,
    validationMode: 'enforce',
    canonical: true,
    plainEnglish:
      'A member with two or more lost/stolen reports in the last 30 days cannot file another (velocity limiter via the VelocityCounter middleware).',
    cedarSource: `forbid (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
) when {
  input.recentReports30d >= 2
};`,
  },
  {
    id: 'P-006',
    effect: 'forbid',
    tools: [TOOLS.reportLostStolen],
    conditions: [{ op: 'missingAny', attrs: ['input.cardId', 'input.userConfirmed', 'input.isStolen'] }],
    enabled: true,
    validationMode: 'enforce',
    canonical: true,
    plainEnglish:
      'A report is forbidden unless cardId, userConfirmed, and isStolen are all present — parameters are validated before the call, not after.',
    cedarSource: `forbid (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
) unless {
  input has cardId && input has userConfirmed && input has isStolen
};`,
  },
  {
    id: 'P-007',
    effect: 'forbid',
    tools: [TOOLS.reportLostStolen],
    conditions: [{ op: 'always' }],
    enabled: false,
    validationMode: 'enforce',
    canonical: true,
    plainEnglish:
      'Emergency kill switch: unconditionally forbid all lost/stolen reports. Disabled by default; toggleable in the governance console. Mean-time-to-disable is a release-gate metric.',
    cedarSource: `// EMERGENCY KILL SWITCH — disabled by default
forbid (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
);`,
  },
  // ---- Baseline scoped permits (default-deny requires explicit permits everywhere) ----
  {
    id: 'P-101',
    effect: 'permit',
    tools: [TOOLS.listCards, TOOLS.getHsaBalance],
    conditions: [{ op: 'eq', attr: 'principal.sessionAuthenticated', value: true }],
    enabled: true,
    validationMode: 'enforce',
    canonical: false,
    plainEnglish: 'An authenticated member may list their own cards and read their own HSA balance.',
    cedarSource: `permit (principal, action in [Action::"cards-mcp___list_cards", Action::"cards-mcp___get_hsa_balance"], resource)
when { principal.sessionAuthenticated == true };`,
  },
  {
    id: 'P-102',
    effect: 'permit',
    tools: [TOOLS.getClaim, TOOLS.uploadDocument, TOOLS.extractReceipt],
    conditions: [
      { op: 'eq', attr: 'principal.sessionAuthenticated', value: true },
      { op: 'eq', attr: 'input.memberScope', value: 'self' },
    ],
    enabled: true,
    validationMode: 'enforce',
    canonical: false,
    plainEnglish: 'An authenticated member may read their own claims and upload/extract documents on them.',
    cedarSource: `permit (principal, action in [Action::"claims-mcp___get_claim", Action::"claims-mcp___upload_document", Action::"claims-mcp___extract_receipt"], resource)
when { principal.sessionAuthenticated == true && input.memberScope == "self" };`,
  },
  {
    id: 'P-103',
    effect: 'permit',
    tools: [TOOLS.submitAppeal, TOOLS.submitClaim],
    conditions: [
      { op: 'eq', attr: 'principal.sessionAuthenticated', value: true },
      { op: 'eq', attr: 'input.userConfirmed', value: true },
    ],
    enabled: true,
    validationMode: 'enforce',
    canonical: false,
    plainEnglish: 'Submitting a claim or an appeal requires an authenticated session AND explicit member confirmation.',
    cedarSource: `permit (principal, action in [Action::"claims-mcp___submit_appeal", Action::"claims-mcp___submit_claim"], resource)
when { principal.sessionAuthenticated == true && input.userConfirmed == true };`,
  },
  {
    id: 'P-104',
    effect: 'permit',
    tools: [TOOLS.reimburseMyself, TOOLS.payForItems],
    conditions: [
      { op: 'eq', attr: 'principal.sessionAuthenticated', value: true },
      { op: 'eq', attr: 'input.userConfirmed', value: true },
    ],
    enabled: true,
    validationMode: 'enforce',
    canonical: false,
    plainEnglish: 'Money movement (reimbursement, payment) requires an authenticated session AND explicit member confirmation.',
    cedarSource: `permit (principal, action in [Action::"payments-mcp___reimburse_myself", Action::"payments-mcp___pay_for_items"], resource)
when { principal.sessionAuthenticated == true && input.userConfirmed == true };`,
  },
  {
    id: 'P-105',
    effect: 'permit',
    tools: [TOOLS.getLifeEventPlan],
    conditions: [{ op: 'eq', attr: 'principal.sessionAuthenticated', value: true }],
    enabled: true,
    validationMode: 'enforce',
    canonical: false,
    plainEnglish: 'An authenticated member may read their own life-event plan and enrollment status.',
    cedarSource: `permit (principal, action == Action::"enrollment-mcp___get_life_event_plan", resource)
when { principal.sessionAuthenticated == true };`,
  },
  {
    id: 'P-107',
    effect: 'permit',
    tools: [TOOLS.updateDependents, TOOLS.updateBeneficiary, TOOLS.updateFsaElection],
    conditions: [
      { op: 'eq', attr: 'principal.sessionAuthenticated', value: true },
      { op: 'eq', attr: 'input.userConfirmed', value: true },
    ],
    enabled: true,
    validationMode: 'enforce',
    canonical: false,
    plainEnglish:
      'Life-event updates (dependents, beneficiary, FSA election) require authentication AND explicit confirmation for each change.',
    cedarSource: `permit (principal, action in [Action::"enrollment-mcp___update_dependents", Action::"enrollment-mcp___update_beneficiary", Action::"enrollment-mcp___update_fsa_election"], resource)
when { principal.sessionAuthenticated == true && input.userConfirmed == true };`,
  },
  {
    id: 'P-106',
    effect: 'permit',
    tools: [TOOLS.searchPlanDocs],
    conditions: [{ op: 'eq', attr: 'principal.sessionAuthenticated', value: true }],
    enabled: true,
    validationMode: 'enforce',
    canonical: false,
    plainEnglish: 'An authenticated member may search the official plan-document knowledge base.',
    cedarSource: `permit (principal, action == Action::"knowledge-mcp___search_plan_docs", resource)
when { principal.sessionAuthenticated == true };`,
  },
  {
    id: 'P-108',
    effect: 'permit',
    tools: [TOOLS.orderReplacement],
    conditions: [
      { op: 'eq', attr: 'principal.sessionAuthenticated', value: true },
      { op: 'containsFrom', attr: 'principal.ownedCardIds', from: 'input.cardId' },
      { op: 'eq', attr: 'input.followsConfirmedReport', value: true },
    ],
    enabled: true,
    validationMode: 'enforce',
    canonical: false,
    plainEnglish:
      'A replacement may be ordered only for a card the member owns, in a session where a confirmed lost/stolen report for that card has already succeeded (flag injected by middleware).',
    cedarSource: `permit (principal, action == Action::"cards-mcp___order_replacement", resource)
when {
  principal.sessionAuthenticated == true &&
  principal.ownedCardIds.contains(input.cardId) &&
  input.followsConfirmedReport == true
};`,
  },
  {
    id: 'P-109',
    effect: 'permit',
    tools: [TOOLS.provisionApplePay],
    conditions: [
      { op: 'eq', attr: 'principal.sessionAuthenticated', value: true },
      { op: 'containsFrom', attr: 'principal.ownedCardIds', from: 'input.cardId' },
      { op: 'eq', attr: 'input.followsConfirmedReport', value: true },
    ],
    enabled: true,
    validationMode: 'enforce',
    canonical: false,
    plainEnglish:
      'A digital wallet card may be provisioned only for a card the member owns, immediately following a confirmed report in the same session (flag injected by middleware).',
    cedarSource: `permit (principal, action == Action::"cards-mcp___provision_apple_pay", resource)
when {
  principal.sessionAuthenticated == true &&
  principal.ownedCardIds.contains(input.cardId) &&
  input.followsConfirmedReport == true
};`,
  },
];

export const CANONICAL_POLICIES = POLICY_INVENTORY.filter((p) => p.canonical);
export const BASELINE_POLICIES = POLICY_INVENTORY.filter((p) => !p.canonical);

export const EVALUATION_SEMANTICS =
  'Any matching forbid → DENY; else ≥ 1 matching permit → ALLOW; else → DENY (default-deny). ' +
  'Middleware failure → most-restrictive flag value (fail closed).';
