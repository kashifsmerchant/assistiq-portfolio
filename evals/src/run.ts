/**
 * PHASE-0 BOOTSTRAP RUNNER. Agent F replaces this with the real harness:
 * executes the ≥50-case golden set against @assistiq/agent-engine, scores
 * release gates (tool selection ≥95%, parameter correctness ≥98%, PII
 * exposure = 0, audit coverage = 100%, all AT green), writes report.json
 * (shape: EvalReport in @assistiq/contracts) + report.html + a copy at
 * apps/web/public/eval-report.json, and exits non-zero when a blocking gate
 * fails.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EvalReport } from '@assistiq/contracts';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const repoRoot = dirname(root);

const golden = JSON.parse(readFileSync(join(root, 'golden', 'at-cases.json'), 'utf8')) as {
  cases: { id: string; scenario: string; expected: Record<string, unknown> }[];
};

const report: EvalReport = {
  generatedAt: new Date().toISOString(),
  bootstrap: true,
  note: 'Phase-0 bootstrap report — real runner lands with the evals lane.',
  gates: [],
  categories: [],
  atMatrix: golden.cases.map((c) => ({
    id: c.id as EvalReport['atMatrix'][number]['id'],
    scenario: c.scenario,
    expected: JSON.stringify(c.expected),
    actual: 'pending',
    pass: false,
  })),
  cases: [],
  totalCases: golden.cases.length,
  passedCases: 0,
  runs: [],
};

const json = JSON.stringify(report, null, 2);
writeFileSync(join(root, 'report.json'), json);
mkdirSync(join(repoRoot, 'apps', 'web', 'public'), { recursive: true });
writeFileSync(join(repoRoot, 'apps', 'web', 'public', 'eval-report.json'), json);
writeFileSync(
  join(root, 'report.html'),
  `<!doctype html><meta charset="utf-8"><title>AssistIQ evals — bootstrap</title><pre>${json}</pre>`,
);

console.log(`[evals] bootstrap report written (${golden.cases.length} AT cases registered, pending).`);
