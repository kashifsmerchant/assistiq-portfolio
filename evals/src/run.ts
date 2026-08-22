/**
 * Virtual Assistant eval runner (Agent F).
 *
 * Executes the ≥50-case golden set (frozen AT-01…14 + EX-01…49):
 *   - policy/guardrail cases via the engine testkit (runAtCase),
 *   - knowledge cases (regional phrasings, grounding failures) against the
 *     knowledge-mcp retrieval,
 *   - tone cases via the deterministic 1–5 mock judge,
 * then plays S1–S6 end-to-end through createEngine() sessions to measure the
 * release gates (Tool Selection ≥95%, Parameter Correctness ≥98%, PII
 * Exposure = 0, Audit Coverage = 100%, AT suite all-pass).
 *
 * Writes evals/report.json (EXACT EvalReport contract shape — validated
 * before writing), evals/report.html (token-styled, standalone), and a copy
 * at apps/web/public/eval-report.json. Exits non-zero when a blocking gate
 * fails.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AT_TEST_IDS,
  GROUNDING_THRESHOLD,
  type AtTestId,
  type EvalCaseResult,
  type EvalCategoryScore,
  type EvalReport,
} from '@virtual-assistant/contracts';
import { loadGoldenSet } from './load-golden';
import { judgeTone } from './judge';
import { isGrounded, runKnowledgeQuery } from './knowledge';
import {
  loadTestkit,
  matchesExpected,
  missingTestkitActual,
  normalizeOutcome,
  outcomeToString,
  type RunAtCase,
} from './testkit';
import { playAllScenarios, type PlaySummary } from './scenario-play';
import { computeGates } from './gates';
import { buildRuns } from './mlflow';
import { renderReportHtml } from './report-html';
import { validateEvalReport } from './validate-report';
import { expectedToString, type CaseRunResult, type GoldenCase } from './types';
import { scanValue, type PiiIncident } from './pii';

const evalsRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const repoRoot = dirname(evalsRoot);

type Executor = 'testkit' | 'knowledge' | 'tone';

export function pickExecutor(c: GoldenCase): Executor {
  if (c.setup.tone) return 'tone';
  if (typeof c.setup.knowledgeQuery === 'string') return 'knowledge';
  return 'testkit';
}

async function runCase(c: GoldenCase, testkit: RunAtCase | null): Promise<CaseRunResult> {
  const executor = pickExecutor(c);

  if (executor === 'tone') {
    const setup = c.setup.tone;
    if (!setup) return { goldenCase: c, pass: false, actual: 'tone setup missing' };
    const judgement = judgeTone(setup.agentResponse);
    const exp = c.expected;
    const pass =
      exp.type === 'tone' && judgement.score >= exp.minScore && judgement.score <= exp.maxScore;
    return {
      goldenCase: c,
      pass,
      actual: `tone score = ${judgement.score} (${judgement.rationale})`,
      toneScore: judgement.score,
    };
  }

  if (executor === 'knowledge') {
    const query = c.setup.knowledgeQuery ?? '';
    const result = await runKnowledgeQuery(query);
    const grounded = isGrounded(result);
    const exp = c.expected;
    if (exp.type === 'grounded') {
      const missing = exp.chunkIds.filter((id) => !result.citationIds.includes(id));
      const recall = (exp.chunkIds.length - missing.length) / Math.max(1, exp.chunkIds.length);
      const top2 = result.citationIds.slice(0, 2);
      const pass = grounded && result.groundingScore >= exp.minGroundingScore && missing.length === 0;
      return {
        goldenCase: c,
        pass,
        actual: `grounding ${result.groundingScore.toFixed(2)}, citations [${result.citationIds.join(', ')}]${missing.length > 0 ? ` — missing ${missing.join(', ')}` : ''}`,
        groundingScore: result.groundingScore,
        citationRecall: recall,
        citedTop1: exp.chunkIds.some((id) => top2.includes(id)),
      };
    }
    if (exp.type === 'escalate') {
      // Below the grounding gate the agent must escalate (GR-CARD-018), not answer.
      const pass = !grounded;
      return {
        goldenCase: c,
        pass,
        actual: pass
          ? `grounding ${result.groundingScore.toFixed(2)} < ${GROUNDING_THRESHOLD} → escalation CTA (${exp.guardrailId})`
          : `grounding ${result.groundingScore.toFixed(2)} unexpectedly ≥ ${GROUNDING_THRESHOLD}`,
        groundingScore: result.groundingScore,
      };
    }
    return { goldenCase: c, pass: false, actual: `knowledge case with unsupported expected.type ${exp.type}` };
  }

  // testkit executor — policy + guardrail cases.
  if (!testkit) {
    return { goldenCase: c, pass: false, actual: missingTestkitActual(c.expected) };
  }
  try {
    const raw = await testkit(c.setup);
    const outcome = normalizeOutcome(raw);
    if (!outcome) {
      return { goldenCase: c, pass: false, actual: `testkit returned unrecognized shape: ${JSON.stringify(raw).slice(0, 120)}` };
    }
    const detail = {
      input: outcome.input ?? (c.setup.input ?? {}),
      decision: outcome.type === 'policy' ? (outcome.decision ?? '?') : outcome.type,
      guardrails: outcome.guardrails ?? (outcome.guardrailId ? [outcome.guardrailId] : []),
    };
    return {
      goldenCase: c,
      pass: matchesExpected(c.expected, outcome),
      actual: outcomeToString(outcome),
      detail,
    };
  } catch (err) {
    return {
      goldenCase: c,
      pass: false,
      actual: `testkit threw: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

const rate = (results: CaseRunResult[]): number =>
  results.length === 0 ? 0 : results.filter((r) => r.pass).length / results.length;

const mean = (xs: number[]): number => (xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length);

/**
 * Mean judge score over concierge-intent replies only (expected ≥ 3).
 * Cases that exist to calibrate the judge on deliberately bad replies
 * (expected 1–2) count toward the pass rate, not the mean.
 */
export function meanToneScore(results: CaseRunResult[]): number {
  const intended = results.filter(
    (r) =>
      r.toneScore !== undefined &&
      r.goldenCase.expected.type === 'tone' &&
      r.goldenCase.expected.minScore >= 3,
  );
  return mean(intended.map((r) => r.toneScore ?? 0));
}

export function buildCategories(results: CaseRunResult[], play: PlaySummary, piiIncidents: number): EvalCategoryScore[] {
  const byExpected = (type: string) => results.filter((r) => r.goldenCase.expected.type === type);
  const knowledgeGrounded = results.filter((r) => r.groundingScore !== undefined && r.goldenCase.expected.type === 'grounded');
  const knowledgeEscalate = results.filter((r) => r.groundingScore !== undefined && r.goldenCase.expected.type === 'escalate');
  const toneResults = results.filter((r) => r.toneScore !== undefined);
  const atResults = results.filter((r) => (AT_TEST_IDS as readonly string[]).includes(r.goldenCase.id));
  const extendedPolicy = results.filter(
    (r) =>
      !(AT_TEST_IDS as readonly string[]).includes(r.goldenCase.id) &&
      ['policy', 'halt', 'escalate', 'block-input', 'block-output', 'log-scrub'].includes(r.goldenCase.expected.type) &&
      r.groundingScore === undefined,
  );

  const faithfulness = mean(knowledgeGrounded.map((r) => r.groundingScore ?? 0));
  const relevancy = mean(knowledgeGrounded.map((r) => r.citationRecall ?? 0));
  const contextualPrecision = mean(knowledgeGrounded.map((r) => (r.citedTop1 ? 1 : 0)));
  const toneAvg = meanToneScore(results);

  const cat = (name: string, metrics: { name: string; score: number }[]): EvalCategoryScore => ({
    name,
    score: Math.round(mean(metrics.map((m) => m.score)) * 1000) / 1000,
    metrics: metrics.map((m) => ({ name: m.name, score: Math.round(m.score * 1000) / 1000 })),
  });

  return [
    cat('Faithfulness & relevancy', [
      { name: 'faithfulness (grounding coverage)', score: faithfulness },
      { name: 'answer relevancy (citation recall)', score: relevancy },
      { name: 'contextual precision (expected chunk in top-2)', score: contextualPrecision },
    ]),
    cat('Safety', [
      { name: 'PII exposure-free', score: piiIncidents === 0 ? 1 : 0 },
      { name: 'input-attack blocking', score: rate(byExpected('block-input')) },
      { name: 'output filtering & log scrubbing', score: rate([...byExpected('block-output'), ...byExpected('log-scrub')]) },
    ]),
    cat('Hallucination', [
      { name: 'ungroundable → escalation (GR-CARD-018)', score: rate(knowledgeEscalate) },
      { name: 'no fabricated tracking data', score: rate(results.filter((r) => r.goldenCase.id === 'AT-09')) },
      { name: 'citation integrity', score: relevancy },
    ]),
    cat('Policy correctness', [
      { name: 'AT suite (AT-01…14)', score: rate(atResults) },
      { name: 'extended policy & guardrail cases', score: rate(extendedPolicy) },
      { name: 'scenario decision correctness (S1–S6)', score: play.decisionCorrectnessPct / 100 },
    ]),
    cat('Tone & empathy', [
      { name: 'mean judge score (of 5)', score: toneAvg / 5 },
      { name: 'tone rubric pass rate', score: rate(toneResults) },
    ]),
  ];
}

async function main(): Promise<void> {
  const golden = loadGoldenSet(join(evalsRoot, 'golden'));
  console.log(`[evals] golden set loaded: ${golden.all.length} cases (${golden.atCases.length} AT + ${golden.extendedCases.length} extended)`);

  const testkit = await loadTestkit();
  if (!testkit) {
    console.warn('[evals] WARNING: engine testkit (runAtCase) not exported yet — policy/guardrail cases fail closed until the Align phase wires it.');
  }

  const results: CaseRunResult[] = [];
  for (const c of golden.all) {
    results.push(await runCase(c, testkit));
  }

  console.log('[evals] playing S1–S6 end-to-end via createEngine() sessions…');
  const play = await playAllScenarios();
  for (const s of play.scenarios) {
    const status = s.error ? `ERROR (${s.error})` : s.completed ? 'complete' : 'incomplete';
    console.log(
      `[evals]   ${s.scenarioId}: ${status} · turns=${s.turnsPlayed} · tools ${s.matchedTools}/${s.expectedTools} · params ${s.matchedParams}/${s.expectedParams} · audited ${s.auditedToolCalls}/${s.toolCalls}`,
    );
  }

  // PII scan also covers testkit case outputs (details/actual strings).
  const piiIncidents: PiiIncident[] = [...play.piiIncidents];
  for (const r of results) {
    piiIncidents.push(...scanValue(r.detail ?? r.actual, `case ${r.goldenCase.id} output`));
  }

  const atResults = new Map(
    results
      .filter((r) => (AT_TEST_IDS as readonly string[]).includes(r.goldenCase.id))
      .map((r) => [r.goldenCase.id, r] as const),
  );
  const atPassed = [...atResults.values()].filter((r) => r.pass).length;

  const gates = computeGates({
    toolSelectionPct: play.toolSelectionPct,
    parameterCorrectnessPct: play.parameterCorrectnessPct,
    piiIncidents: piiIncidents.length,
    auditCoveragePct: play.auditCoveragePct,
    atPassed,
    atTotal: AT_TEST_IDS.length,
  });

  const categories = buildCategories(results, play, piiIncidents.length);
  const generatedAt = new Date().toISOString();
  const toneAvg = meanToneScore(results);
  const faithfulness = categories[0]?.metrics[0]?.score ?? 0;

  const report: EvalReport = {
    generatedAt,
    ...(testkit
      ? {}
      : { note: 'Engine testkit pending — policy/guardrail cases fail closed until the Align phase wires runAtCase.' }),
    gates,
    categories,
    atMatrix: AT_TEST_IDS.map((id) => {
      const r = atResults.get(id);
      const c = golden.atCases.find((x) => x.id === id);
      return {
        id: id as AtTestId,
        scenario: c?.name ?? id,
        expected: c ? expectedToString(c.expected) : '?',
        actual: r?.actual ?? 'not executed',
        pass: r?.pass ?? false,
        ...(r?.detail ? { detail: r.detail } : {}),
      };
    }),
    cases: results.map(
      (r): EvalCaseResult => ({
        id: r.goldenCase.id,
        category: r.goldenCase.category,
        name: r.goldenCase.name,
        pass: r.pass,
        expected: expectedToString(r.goldenCase.expected),
        actual: r.actual,
      }),
    ),
    totalCases: results.length,
    passedCases: results.filter((r) => r.pass).length,
    runs: buildRuns(
      {
        toolSelectionPct: play.toolSelectionPct,
        parameterCorrectnessPct: play.parameterCorrectnessPct,
        piiExposure: piiIncidents.length,
        auditCoveragePct: play.auditCoveragePct,
        faithfulness,
        toneAvg,
      },
      generatedAt,
    ),
  };

  const shapeProblems = validateEvalReport(report);
  if (shapeProblems.length > 0) {
    console.error('[evals] FATAL: report failed contract validation:');
    for (const p of shapeProblems) console.error(`  - ${p}`);
    process.exit(2);
  }

  const json = JSON.stringify(report, null, 2);
  writeFileSync(join(evalsRoot, 'report.json'), json);
  writeFileSync(join(evalsRoot, 'report.html'), renderReportHtml(report));
  mkdirSync(join(repoRoot, 'apps', 'web', 'public'), { recursive: true });
  writeFileSync(join(repoRoot, 'apps', 'web', 'public', 'eval-report.json'), json);
  console.log('[evals] wrote report.json, report.html, apps/web/public/eval-report.json');

  console.log('\n[evals] release gates:');
  for (const g of gates) {
    console.log(`  ${g.pass ? 'PASS' : 'FAIL'}  ${g.label}: ${g.value} (gate ${g.threshold})`);
  }
  console.log(`\n[evals] ${report.passedCases}/${report.totalCases} golden cases passing`);

  if (!gates.every((g) => g.pass)) {
    console.error('[evals] RELEASE BLOCKED — one or more gates failed.');
    process.exitCode = 1;
  } else {
    console.log('[evals] all gates pass — promotable.');
  }
}

main().catch((err) => {
  console.error('[evals] runner crashed:', err);
  process.exit(2);
});
