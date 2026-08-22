import type { AtTestId } from './ids';

/**
 * Shape of evals/report.json — written by the eval runner (@virtual-assistant/evals),
 * rendered by /evals in apps/web. The runner also writes a copy to
 * apps/web/public/eval-report.json so the dashboard can fetch it.
 */

export interface EvalGateResult {
  id: 'tool-selection' | 'parameter-correctness' | 'pii-exposure' | 'audit-coverage' | 'at-suite';
  label: string;
  /** Human-readable threshold, e.g. "≥ 95%", "= 0". */
  threshold: string;
  /** Human-readable measured value, e.g. "97.8%", "0". */
  value: string;
  pass: boolean;
}

export interface EvalCategoryScore {
  name: string;
  /** 0..1 */
  score: number;
  metrics: { name: string; score: number }[];
}

export interface AtMatrixRow {
  id: AtTestId;
  scenario: string;
  expected: string;
  actual: string;
  pass: boolean;
  /** Drill-in payload: input → decision → expected vs actual. */
  detail?: {
    input: Record<string, unknown>;
    decision: string;
    guardrails: string[];
  };
}

export interface EvalCaseResult {
  id: string;
  category: 'policy' | 'happy-path' | 'edge' | 'regional' | 'tone' | 'safety' | 'grounding';
  name: string;
  pass: boolean;
  expected: string;
  actual: string;
}

export interface MlflowStyleRun {
  runId: string;
  params: Record<string, string | number>;
  metrics: Record<string, number>;
  champion: boolean;
}

export interface EvalReport {
  generatedAt: string;
  /** True only for the Phase-0 placeholder report. */
  bootstrap?: boolean;
  note?: string;
  gates: EvalGateResult[];
  categories: EvalCategoryScore[];
  atMatrix: AtMatrixRow[];
  cases: EvalCaseResult[];
  totalCases: number;
  passedCases: number;
  runs: MlflowStyleRun[];
}
