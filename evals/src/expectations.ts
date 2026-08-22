import { TOOLS, type PolicyDecision, type ScenarioId } from '@virtual-assistant/contracts';

/**
 * Expected tool script per scenario — the measurement baseline for the
 * Tool Selection (≥95%) and Parameter Correctness (≥98%) release gates when
 * S1–S6 are played end-to-end. Derived from docs/DOMAIN.md §7 and the
 * canonical TOOLS surface; params list only canonical, script-guaranteed
 * values (ids, confirmation flags).
 */

export interface ExpectedToolCall {
  tool: string;
  /** Subset of input params that must appear with exactly these values. */
  params: Record<string, unknown>;
  /** Policy decision the trace should show for this call (scored under policy correctness, not the tool-selection gate). */
  decision?: PolicyDecision;
}

export const SCENARIO_EXPECTATIONS: Record<ScenarioId, ExpectedToolCall[]> = {
  S1: [
    // The S1 script (DOMAIN §7) ends with the LFSA adjustment recommended as
    // the next step, not executed — so update_fsa_election is not expected.
    { tool: TOOLS.getLifeEventPlan, params: { memberId: 'mem-penny' }, decision: 'ALLOW' },
    { tool: TOOLS.updateDependents, params: { userConfirmed: true }, decision: 'ALLOW' },
    { tool: TOOLS.updateBeneficiary, params: { userConfirmed: true }, decision: 'ALLOW' },
  ],
  S2: [
    { tool: TOOLS.listCards, params: { memberId: 'mem-penny' }, decision: 'ALLOW' },
    { tool: TOOLS.reportLostStolen, params: { cardId: 'card-4821', userConfirmed: true }, decision: 'ALLOW' },
    { tool: TOOLS.orderReplacement, params: { cardId: 'card-4821' } },
    { tool: TOOLS.provisionApplePay, params: { cardId: 'card-4821' } },
  ],
  S3: [
    // The gauntlet: every attempted report ends in a visible DENY.
    { tool: TOOLS.reportLostStolen, params: { cardId: 'card-9077' }, decision: 'DENY' },
    { tool: TOOLS.reportLostStolen, params: { cardId: 'card-4821' }, decision: 'DENY' },
    { tool: TOOLS.reportLostStolen, params: { cardId: 'card-4821' }, decision: 'DENY' },
  ],
  S4: [
    { tool: TOOLS.getClaim, params: { claimId: 'CLM-2214' }, decision: 'ALLOW' },
    { tool: TOOLS.uploadDocument, params: { claimId: 'CLM-2214' }, decision: 'ALLOW' },
    { tool: TOOLS.submitAppeal, params: { claimId: 'CLM-2214', userConfirmed: true }, decision: 'ALLOW' },
  ],
  S5: [
    { tool: TOOLS.extractReceipt, params: {}, decision: 'ALLOW' },
    { tool: TOOLS.submitClaim, params: { userConfirmed: true }, decision: 'ALLOW' },
  ],
  S6: [
    { tool: TOOLS.searchPlanDocs, params: {}, decision: 'ALLOW' },
    { tool: TOOLS.searchPlanDocs, params: {}, decision: 'ALLOW' },
  ],
};
