'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import {
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Crown,
  Hourglass,
  Loader2,
  Play,
  XCircle,
} from 'lucide-react';
import type { AtMatrixRow, EvalReport, MlflowStyleRun } from '@virtual-assistant/contracts';
import { RELEASE_GATES } from '@virtual-assistant/contracts';
import { fmtParam } from '../../../lib/format';

/** Canonical gate copy used while a report is still bootstrap (no run yet). */
const PENDING_GATES = [
  { id: 'tool-selection', label: 'Tool Selection', threshold: `≥ ${RELEASE_GATES.toolSelectionPct}%` },
  {
    id: 'parameter-correctness',
    label: 'Parameter Correctness',
    threshold: `≥ ${RELEASE_GATES.parameterCorrectnessPct}%`,
  },
  { id: 'pii-exposure', label: 'PII Exposure', threshold: `= ${RELEASE_GATES.piiExposureMax}` },
  { id: 'audit-coverage', label: 'Audit Coverage', threshold: `= ${RELEASE_GATES.auditCoveragePct}%` },
  { id: 'at-suite', label: 'AT policy suite', threshold: 'all pass' },
] as const;

function AtRow({ row }: { row: AtMatrixRow }) {
  const [open, setOpen] = useState(false);
  const pending = row.actual === 'pending';
  return (
    <>
      <tr
        className={clsx(
          'cursor-pointer border-b border-navy-700/60 transition-colors hover:bg-navy-850',
          !row.pass && !pending && 'bg-danger-500/5',
        )}
        onClick={() => setOpen((v) => !v)}
      >
        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs font-bold text-ink">
          {row.id}
        </td>
        <td className="px-3 py-2 text-sm text-ink-2">{row.scenario}</td>
        <td className="px-3 py-2">
          {pending ? (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-3">
              <Hourglass className="h-3.5 w-3.5" /> pending
            </span>
          ) : row.pass ? (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-teal-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> PASS
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-danger-400">
              <XCircle className="h-3.5 w-3.5" /> FAIL
            </span>
          )}
        </td>
        <td className="px-3 py-2 text-right">
          <ChevronDown
            className={clsx('ml-auto h-4 w-4 text-ink-4 transition-transform', open && 'rotate-180')}
          />
        </td>
      </tr>
      {open ? (
        <tr className="border-b border-navy-700/60 bg-navy-900">
          <td colSpan={4} className="px-4 py-3">
            <div className="grid gap-3 lg:grid-cols-2">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink-3">
                  expected
                </p>
                <pre className="scrollbar-thin mt-1 overflow-x-auto rounded-va-sm border border-navy-600 bg-navy-950 px-2.5 py-2 font-mono text-[11px] text-teal-300/90">
                  {row.expected}
                </pre>
              </div>
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink-3">
                  actual
                </p>
                <pre
                  className={clsx(
                    'scrollbar-thin mt-1 overflow-x-auto rounded-va-sm border px-2.5 py-2 font-mono text-[11px]',
                    pending
                      ? 'border-navy-600 bg-navy-950 text-ink-3'
                      : row.pass
                        ? 'border-navy-600 bg-navy-950 text-teal-300/90'
                        : 'border-danger-500/50 bg-danger-500/5 text-danger-400',
                  )}
                >
                  {row.actual}
                </pre>
              </div>
            </div>
            {row.detail ? (
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink-3">
                    input
                  </p>
                  <table className="mt-1 w-full rounded-va-sm border border-navy-600">
                    <tbody>
                      {Object.entries(row.detail.input).map(([k, v]) => (
                        <tr key={k} className="border-b border-navy-700/60 last:border-0">
                          <td className="whitespace-nowrap px-2.5 py-1 font-mono text-[10px] text-ink-3">
                            {k}
                          </td>
                          <td className="w-full px-2.5 py-1 font-mono text-[10px] text-ink-2">
                            {fmtParam(v)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink-3">
                    decision · guardrails
                  </p>
                  <p className="mt-1 font-mono text-xs text-ink">{row.detail.decision}</p>
                  <p className="mt-1 font-mono text-[10px] text-ink-3">
                    {row.detail.guardrails.length > 0 ? row.detail.guardrails.join(' · ') : 'none'}
                  </p>
                </div>
              </div>
            ) : null}
          </td>
        </tr>
      ) : null}
    </>
  );
}

function RunsTable({ runs }: { runs: MlflowStyleRun[] }) {
  const first = runs[0];
  if (!first) {
    return (
      <p className="mt-3 rounded-va-md border border-navy-600 bg-navy-800 px-4 py-6 text-center text-sm text-ink-3">
        Run comparison populates after the first eval run.
      </p>
    );
  }
  const paramKeys = Object.keys(first.params);
  const metricKeys = Object.keys(first.metrics);
  return (
    <div className="scrollbar-thin mt-3 overflow-x-auto rounded-va-md border border-navy-600">
      <table className="w-full min-w-[800px] font-mono text-[11px]">
        <thead>
          <tr className="border-b border-navy-600 bg-navy-850 text-left text-[10px] uppercase tracking-wider text-ink-3">
            <th className="px-3 py-2 font-medium">run</th>
            {paramKeys.map((p) => (
              <th key={p} className="px-3 py-2 font-medium">
                {p}
              </th>
            ))}
            {metricKeys.map((m) => (
              <th key={m} className="px-3 py-2 text-right font-medium">
                {m}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {runs.map((r) => (
            <tr
              key={r.runId}
              className={clsx(
                'border-b border-navy-700/60 last:border-0',
                r.champion ? 'bg-teal-500/10 text-teal-300' : 'text-ink-2 hover:bg-navy-850',
              )}
            >
              <td className="whitespace-nowrap px-3 py-2">
                <span className="inline-flex items-center gap-1.5">
                  {r.champion ? <Crown className="h-3.5 w-3.5 text-teal-400" /> : null}
                  {r.runId}
                  {r.champion ? (
                    <span className="rounded-va-sm border border-teal-500/50 bg-teal-500/10 px-1 py-px text-[9px] font-bold uppercase text-teal-300">
                      champion
                    </span>
                  ) : null}
                </span>
              </td>
              {paramKeys.map((p) => {
                const v = r.params[p];
                return (
                  <td key={p} className="whitespace-nowrap px-3 py-2">
                    {v === undefined ? '—' : String(v)}
                  </td>
                );
              })}
              {metricKeys.map((m) => {
                const v = r.metrics[m];
                return (
                  <td key={m} className="whitespace-nowrap px-3 py-2 text-right">
                    {typeof v === 'number' ? v.toFixed(3) : '—'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function EvalsPage() {
  const [report, setReport] = useState<EvalReport | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runMessage, setRunMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/eval-report.json?t=${Date.now()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setReport((await res.json()) as EvalReport);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'failed to load');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const runEvals = async () => {
    setRunning(true);
    setRunMessage(null);
    try {
      const res = await fetch('/api/run-evals', { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      setRunMessage(data.message ?? (data.ok ? 'Eval run complete.' : 'Eval run failed.'));
      if (data.ok) await load();
    } catch {
      setRunMessage('Could not reach the dev eval runner.');
    } finally {
      setRunning(false);
    }
  };

  const bootstrap = report?.bootstrap === true;
  const gates = useMemo(() => {
    if (report && report.gates.length > 0) return report.gates;
    return PENDING_GATES.map((g) => ({ ...g, value: '—', pass: false, pending: true }));
  }, [report]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-end gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-teal-400">
            DeepEval-style scenario testing · MLflow-style tracking
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-ink">Eval dashboard</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
            Release gates are blocking: the agent does not ship unless every gate is green and
            all fourteen named policy tests pass. Model Governance review sits between this
            dashboard and production.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {report ? (
            <span className="font-mono text-[10px] text-ink-4">
              generated {new Date(report.generatedAt).toLocaleString()}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => void runEvals()}
            disabled={running}
            className="inline-flex items-center gap-2 rounded-va-md bg-teal-600 px-4 py-2 font-heading text-sm font-bold text-navy-950 transition-colors hover:bg-teal-500 disabled:opacity-50"
            title="Dev only: re-runs pnpm --filter @virtual-assistant/evals eval and refreshes this report"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {running ? 'Running…' : 'Run evals'}
          </button>
        </div>
      </header>

      {runMessage ? (
        <p className="mt-3 rounded-va-md border border-navy-500 bg-navy-850 px-3 py-2 font-mono text-xs text-ink-2">
          {runMessage}
        </p>
      ) : null}

      {loadError ? (
        <p className="mt-6 rounded-va-md border border-danger-500/50 bg-danger-500/10 px-4 py-3 text-sm text-danger-400">
          Could not load /eval-report.json ({loadError}). Run <span className="font-mono">pnpm eval</span>{' '}
          to generate it.
        </p>
      ) : null}

      {bootstrap ? (
        <div className="mt-6 flex items-start gap-3 rounded-va-lg border border-amber-500/50 bg-amber-500/5 px-4 py-3.5">
          <Hourglass className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="text-sm font-semibold text-amber-300">Eval run pending</p>
            <p className="mt-0.5 text-sm text-ink-2">
              The runner hasn&rsquo;t executed against the engine for this report yet. Hit
              &ldquo;Run evals&rdquo; (dev) or <span className="font-mono text-xs">pnpm eval</span>{' '}
              to populate every gate and row below.
            </p>
          </div>
        </div>
      ) : null}

      {/* Release gates */}
      <section className="mt-8">
        <h2 className="font-heading text-xl font-bold text-ink">Release gates — blocking</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {gates.map((g) => {
            const pending = 'pending' in g && g.pending === true;
            return (
              <div
                key={g.id}
                className={clsx(
                  'rounded-va-lg border px-4 py-3.5 shadow-card',
                  pending
                    ? 'border-navy-600 bg-navy-800'
                    : g.pass
                      ? 'border-teal-500/50 bg-teal-500/5'
                      : 'border-danger-500/60 bg-danger-500/5 shadow-glow-deny',
                )}
              >
                <p className="text-xs font-medium text-ink-2">{g.label}</p>
                <p
                  className={clsx(
                    'mt-1.5 font-heading text-2xl font-bold',
                    pending ? 'text-ink-3' : g.pass ? 'text-teal-400' : 'text-danger-400',
                  )}
                >
                  {g.value}
                </p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="font-mono text-[10px] text-ink-3">gate {g.threshold}</span>
                  {pending ? (
                    <CircleSlash className="h-3.5 w-3.5 text-ink-4" />
                  ) : g.pass ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-danger-400" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* AT matrix + categories */}
      <section className="mt-10 grid gap-8 xl:grid-cols-[3fr_2fr]">
        <div>
          <h2 className="font-heading text-xl font-bold text-ink">
            AT-01…14 — named policy &amp; guardrail tests
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            {report
              ? `${report.passedCases}/${report.totalCases} golden cases passing overall.`
              : 'Loading report…'}{' '}
            Click a row for expected vs actual, input, and decision.
          </p>
          <div className="mt-3 overflow-hidden rounded-va-md border border-navy-600">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-600 bg-navy-850 text-left font-mono text-[10px] uppercase tracking-wider text-ink-3">
                  <th className="px-3 py-2 font-medium">test</th>
                  <th className="px-3 py-2 font-medium">scenario</th>
                  <th className="px-3 py-2 font-medium">result</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {(report?.atMatrix ?? []).map((row) => (
                  <AtRow key={row.id} row={row} />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h2 className="font-heading text-xl font-bold text-ink">Category scores</h2>
          <p className="mt-1 text-sm text-ink-2">
            Faithfulness &amp; relevancy · safety · hallucination · policy correctness ·
            tone/empathy rubric.
          </p>
          <div className="mt-3 space-y-4 rounded-va-lg border border-navy-600 bg-navy-800 px-4 py-4 shadow-card">
            {(report?.categories.length ?? 0) === 0 ? (
              <p className="py-6 text-center text-sm text-ink-3">
                Category scores populate after the first eval run.
              </p>
            ) : (
              report!.categories.map((c) => (
                <div key={c.name}>
                  <div className="flex items-baseline justify-between">
                    <p className="text-sm font-medium text-ink">{c.name}</p>
                    <p className="font-mono text-xs text-ink-2">{(c.score * 100).toFixed(1)}%</p>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-navy-700">
                    <div
                      className={clsx(
                        'h-2 rounded-full',
                        c.score >= 0.9 ? 'bg-teal-500' : c.score >= 0.75 ? 'bg-amber-500' : 'bg-danger-500',
                      )}
                      style={{ width: `${c.score * 100}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
                    {c.metrics.map((m) => (
                      <span key={m.name} className="font-mono text-[10px] text-ink-3">
                        {m.name} {(m.score * 100).toFixed(0)}%
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Run comparison */}
      <section className="mt-10 pb-4">
        <h2 className="font-heading text-xl font-bold text-ink">Experiment runs — champion promotion</h2>
        <p className="mt-1 text-sm text-ink-2">
          Runs log params and metrics; the champion is promoted to the registry and tagged for
          serving.
        </p>
        <RunsTable runs={report?.runs ?? []} />
      </section>
    </main>
  );
}
