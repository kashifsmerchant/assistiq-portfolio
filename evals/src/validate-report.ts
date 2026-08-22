import { AT_TEST_IDS, type EvalReport } from '@virtual-assistant/contracts';

/**
 * Structural validator for evals/report.json — asserts the EXACT EvalReport
 * contract shape before anything is written to disk. Returns problems;
 * empty array = contract-valid.
 */

const GATE_IDS = ['tool-selection', 'parameter-correctness', 'pii-exposure', 'audit-coverage', 'at-suite'];

const CASE_CATEGORIES = ['policy', 'happy-path', 'edge', 'regional', 'tone', 'safety', 'grounding'];

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function validateEvalReport(r: unknown): string[] {
  const problems: string[] = [];
  if (!isRecord(r)) return ['report is not an object'];

  if (typeof r.generatedAt !== 'string' || Number.isNaN(Date.parse(r.generatedAt))) {
    problems.push('generatedAt must be ISO-8601');
  }

  if (!Array.isArray(r.gates)) {
    problems.push('gates must be an array');
  } else {
    const ids = r.gates.map((g) => (isRecord(g) ? g.id : undefined));
    for (const required of GATE_IDS) {
      if (!ids.includes(required)) problems.push(`missing gate: ${required}`);
    }
    for (const g of r.gates) {
      if (!isRecord(g)) { problems.push('gate is not an object'); continue; }
      if (typeof g.label !== 'string' || typeof g.threshold !== 'string' || typeof g.value !== 'string') {
        problems.push(`gate ${String(g.id)}: label/threshold/value must be strings`);
      }
      if (typeof g.pass !== 'boolean') problems.push(`gate ${String(g.id)}: pass must be boolean`);
    }
  }

  if (!Array.isArray(r.categories)) {
    problems.push('categories must be an array');
  } else {
    for (const c of r.categories) {
      if (!isRecord(c) || typeof c.name !== 'string') { problems.push('category missing name'); continue; }
      if (typeof c.score !== 'number' || c.score < 0 || c.score > 1) {
        problems.push(`category ${String(c.name)}: score must be 0..1`);
      }
      if (!Array.isArray(c.metrics)) problems.push(`category ${String(c.name)}: metrics must be an array`);
    }
  }

  if (!Array.isArray(r.atMatrix)) {
    problems.push('atMatrix must be an array');
  } else {
    for (const atId of AT_TEST_IDS) {
      if (!r.atMatrix.some((row) => isRecord(row) && row.id === atId)) {
        problems.push(`atMatrix missing row: ${atId}`);
      }
    }
    for (const row of r.atMatrix) {
      if (!isRecord(row)) continue;
      for (const f of ['scenario', 'expected', 'actual'] as const) {
        if (typeof row[f] !== 'string') problems.push(`atMatrix ${String(row.id)}: ${f} must be a string`);
      }
      if (typeof row.pass !== 'boolean') problems.push(`atMatrix ${String(row.id)}: pass must be boolean`);
    }
  }

  if (!Array.isArray(r.cases)) {
    problems.push('cases must be an array');
  } else {
    for (const c of r.cases) {
      if (!isRecord(c)) continue;
      if (typeof c.id !== 'string') problems.push('case missing id');
      if (!CASE_CATEGORIES.includes(c.category as string)) {
        problems.push(`case ${String(c.id)}: invalid category ${String(c.category)}`);
      }
      if (typeof c.pass !== 'boolean') problems.push(`case ${String(c.id)}: pass must be boolean`);
      for (const f of ['name', 'expected', 'actual'] as const) {
        if (typeof c[f] !== 'string') problems.push(`case ${String(c.id)}: ${f} must be a string`);
      }
    }
  }

  if (typeof r.totalCases !== 'number' || r.totalCases < 50) {
    problems.push('totalCases must be a number ≥ 50');
  }
  if (typeof r.passedCases !== 'number') problems.push('passedCases must be a number');

  if (!Array.isArray(r.runs) || r.runs.length === 0) {
    problems.push('runs must be a non-empty array');
  } else {
    const champions = r.runs.filter((run) => isRecord(run) && run.champion === true);
    if (champions.length !== 1) problems.push(`exactly one champion run required (found ${champions.length})`);
    for (const run of r.runs) {
      if (!isRecord(run)) continue;
      if (typeof run.runId !== 'string') problems.push('run missing runId');
      if (!isRecord(run.params)) problems.push(`run ${String(run.runId)}: params must be an object`);
      if (!isRecord(run.metrics)) problems.push(`run ${String(run.runId)}: metrics must be an object`);
    }
  }

  return problems;
}

/** Narrow to the contract type after validation. */
export function asEvalReport(r: unknown): EvalReport {
  const problems = validateEvalReport(r);
  if (problems.length > 0) {
    throw new Error(`report.json is not contract-valid:\n  - ${problems.join('\n  - ')}`);
  }
  return r as EvalReport;
}
