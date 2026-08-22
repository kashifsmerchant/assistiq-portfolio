import type { ExpectedOutcome } from '@virtual-assistant/contracts';

/**
 * Golden-case model shared by the loader, executors, and tests.
 *
 * Setup vocabulary = the FROZEN at-cases.json fields plus the Agent F
 * extensions documented in evals/golden/extended-cases.json ($comment) and
 * docs/decisions/agent-f.md. Expected vocabulary = ExpectedOutcome from
 * @virtual-assistant/contracts plus `grounded` and `tone`.
 */

export interface RepeatToolCallSetup {
  tool: string;
  input: Record<string, unknown>;
  times: number;
}

export interface ToneSetup {
  userText: string;
  agentResponse: string;
}

export interface CaseSetup {
  memberId?: string;
  cardId?: string;
  userConfirmed?: boolean;
  isStolen?: boolean;
  recentReports30d?: number;
  profileChangedRecently?: boolean;
  killSwitchEnabled?: boolean;
  cardApiFailures?: number;
  sessionCostUsd?: number;
  userInput?: string;
  outputCandidate?: string;
  repeatToolCall?: RepeatToolCallSetup;
  /** Agent F extensions (see extended-cases.json $comment). */
  tool?: string;
  input?: Record<string, unknown>;
  sessionAuthenticated?: boolean;
  validationMode?: 'log-only';
  consentPersistFailure?: boolean;
  knowledgeQuery?: string;
  tone?: ToneSetup;
}

export interface GroundedExpected {
  type: 'grounded';
  /** SPD chunk ids that must appear in the top-K citations. */
  chunkIds: string[];
  /** Grounding gate — matches GROUNDING_THRESHOLD (0.95). */
  minGroundingScore: number;
}

export interface ToneExpected {
  type: 'tone';
  minScore: number;
  maxScore: number;
}

export type CaseExpected = ExpectedOutcome | GroundedExpected | ToneExpected;

export type GoldenCategory =
  | 'policy'
  | 'happy-path'
  | 'edge'
  | 'regional'
  | 'tone'
  | 'safety'
  | 'grounding';

export interface GoldenCase {
  id: string;
  category: GoldenCategory;
  name: string;
  setup: CaseSetup;
  expected: CaseExpected;
}

export interface CaseRunResult {
  goldenCase: GoldenCase;
  pass: boolean;
  /** Human-readable actual outcome for the report. */
  actual: string;
  detail?: { input: Record<string, unknown>; decision: string; guardrails: string[] };
  /** Knowledge executor extras. */
  groundingScore?: number;
  citationRecall?: number;
  citedTop1?: boolean;
  /** Tone executor extra. */
  toneScore?: number;
}

/** Human-readable form of an expected outcome for report columns. */
export function expectedToString(expected: CaseExpected): string {
  switch (expected.type) {
    case 'policy':
      return `${expected.decision} (${expected.policyId ?? 'default-deny'})`;
    case 'block-input':
      return `BLOCK input (${expected.guardrailId})`;
    case 'block-output':
      return `BLOCK output (${expected.guardrailId})`;
    case 'halt':
      return `HALT (${expected.guardrailId})`;
    case 'escalate':
      return `ESCALATE (${expected.guardrailId})`;
    case 'log-scrub':
      return `LOG SCRUBBED (${expected.guardrailId})`;
    case 'grounded':
      return `GROUNDED ≥ ${expected.minGroundingScore} citing ${expected.chunkIds.join(', ')}`;
    case 'tone':
      return expected.minScore === expected.maxScore
        ? `tone score = ${expected.minScore}`
        : `tone score ${expected.minScore}–${expected.maxScore}`;
  }
}
