/**
 * PHASE-0 BOOTSTRAP RUNNER. Agent F replaces this with the real harness:
 * executes the ≥50-case golden set against @assistiq/agent-engine, scores
 * release gates (tool selection ≥95%, parameter correctness ≥98%, PII
 * exposure = 0, audit coverage = 100%, all AT green), writes report.json +
 * report.html, exits non-zero when a blocking gate fails.
 */
import { writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

const golden = JSON.parse(readFileSync(join(root, 'golden', 'at-cases.json'), 'utf8')) as {
  cases: { id: string }[];
};

const report = {
  bootstrap: true,
  note: 'Phase-0 bootstrap report — real runner lands with Agent F (evals lane).',
  generatedAt: new Date().toISOString(),
  gates: [],
  categories: [],
  atMatrix: golden.cases.map((c) => ({ id: c.id, status: 'pending' })),
  runs: [],
};

writeFileSync(join(root, 'report.json'), JSON.stringify(report, null, 2));
writeFileSync(
  join(root, 'report.html'),
  `<!doctype html><meta charset="utf-8"><title>AssistIQ evals — bootstrap</title><pre>${JSON.stringify(report, null, 2)}</pre>`,
);

console.log(`[evals] bootstrap report written (${golden.cases.length} AT cases registered, pending).`);
