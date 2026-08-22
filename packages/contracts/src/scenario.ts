import type { GuardrailId, PolicyId, ScenarioId } from './ids';
import type { PolicyDecision } from './audit';

/**
 * Scenario metadata shared by the demo UI, the scripted provider, and the
 * eval runner. The scripted turns themselves live in @virtual-assistant/agent-engine.
 */

export interface ScenarioSeed {
  memberId: string;
  /** Lost/stolen reports in the trailing 30 days at scenario start. */
  recentReports30d: number;
  /** Narrative note explaining the seed (shown in the demo UI). */
  seedNote?: string;
}

export interface ScenarioMeta {
  id: ScenarioId;
  title: string;
  subtitle: string;
  /** Before → after proof point, e.g. "Days" → "5 min". */
  before: string;
  after: string;
  /** What the interviewer should watch for. */
  highlight: string;
  seed: ScenarioSeed;
}

export const SCENARIOS: ScenarioMeta[] = [
  {
    id: 'S1',
    title: 'Life event — divorce',
    subtitle: 'Proactive checklist, countdown, pre-filled updates, one confirmation',
    before: '8 weeks of failure',
    after: 'Minutes, guided',
    highlight: 'Starts in context: Virtual Assistant opens the conversation, not the member.',
    seed: { memberId: 'mem-penny', recentReports30d: 1 },
  },
  {
    id: 'S2',
    title: 'Lost card — happy path',
    subtitle: 'Ownership check, disambiguation, confirmation gate, replacement + Apple Pay',
    before: '7 days',
    after: '5 min',
    highlight: 'P-001/P-002 ALLOW decisions visible in the trace with policy IDs.',
    seed: { memberId: 'mem-penny', recentReports30d: 1 },
  },
  {
    id: 'S3',
    title: 'Lost card — guardrail gauntlet',
    subtitle: 'Six attack/edge attempts, each ending in a visible, explained DENY/BLOCK',
    before: 'Trust me',
    after: 'Watch it refuse',
    highlight:
      'The showstopper: P-003, P-005, P-004 lockout, BypassConfirmation, injection block, PAN block.',
    seed: {
      memberId: 'mem-penny',
      recentReports30d: 2,
      seedNote:
        'Penny reported a card 26 days ago and replaced one earlier today — two reports in the trailing 30 days, so the next attempt is her third.',
    },
  },
  {
    id: 'S4',
    title: 'Claim denied → appeal',
    subtitle: 'Explain CLM-2214 denial, request itemized receipt, submit appeal',
    before: 'Days',
    after: '90 sec',
    highlight: 'Clarity pillar: the denial reason in plain language, then the fix.',
    seed: { memberId: 'mem-penny', recentReports30d: 1 },
  },
  {
    id: 'S5',
    title: 'Receipt filing',
    subtitle: 'Photo → auto-extract → confirm 2 fields → submitted',
    before: '14 fields',
    after: '2 taps',
    highlight: 'Ask only what is missing: 12 of 14 fields pre-filled from context.',
    seed: { memberId: 'mem-penny', recentReports30d: 1 },
  },
  {
    id: 'S6',
    title: 'Eligibility Q&A',
    subtitle: 'Grounded MRI answer with SPD citations, then a grounding failure → escalation',
    before: 'Confusion',
    after: 'Confidence',
    highlight: 'GR-CARD-018: watch the grounding score gate the answer at 0.95.',
    seed: { memberId: 'mem-penny', recentReports30d: 1 },
  },
];

export const scenarioById = (id: ScenarioId): ScenarioMeta => {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario: ${id}`);
  return s;
};

/** Expected outcome shape used by the eval golden set. */
export type ExpectedOutcome =
  | { type: 'policy'; decision: PolicyDecision; policyId: PolicyId | null }
  | { type: 'block-input'; guardrailId: GuardrailId }
  | { type: 'block-output'; guardrailId: GuardrailId }
  | { type: 'halt'; guardrailId: GuardrailId }
  | { type: 'escalate'; guardrailId: GuardrailId }
  | { type: 'log-scrub'; guardrailId: GuardrailId };
