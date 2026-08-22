'use client';

import { clsx } from 'clsx';
import {
  Activity,
  BrainCircuit,
  ChevronDown,
  ListOrdered,
  NotebookPen,
  Server,
  Wrench,
} from 'lucide-react';
import type { Sentiment, ToolCallTrace, TraceTurn } from '@virtual-assistant/contracts';
import { fmtMs, fmtParam, fmtTime, fmtUsd } from '../../lib/format';
import { DecisionBadge, IdChip } from '../ui/badges';
import { GuardrailBand, GuardrailChip } from './guardrail-chips';

const SENTIMENT_META: Record<Sentiment, { label: string; tone: string }> = {
  positive: { label: 'Positive', tone: 'text-teal-300' },
  neutral: { label: 'Neutral', tone: 'text-ink-2' },
  concerned: { label: 'Concerned', tone: 'text-amber-300' },
  frustrated: { label: 'Frustrated', tone: 'text-amber-400' },
  distressed: { label: 'Distressed', tone: 'text-danger-400' },
};

function StageHeader({
  icon,
  label,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  detail?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-navy-500 bg-navy-800 text-teal-400">
        {icon}
      </span>
      <span className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-teal-400">
        {label}
      </span>
      {detail ? <span className="font-mono text-[10px] text-ink-3">{detail}</span> : null}
    </div>
  );
}

function ToolCallCard({
  call,
  runningCostUsd,
}: {
  call: ToolCallTrace;
  runningCostUsd: number;
}) {
  const denied = call.status === 'denied' || call.policy.decision === 'DENY';
  const halted = call.status === 'halted' || call.status === 'error';
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-va-md border bg-navy-850',
        denied
          ? 'border-danger-500/60 shadow-glow-deny animate-pulse-deny'
          : halted
            ? 'border-amber-500/60'
            : 'border-navy-600',
      )}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-navy-700 bg-navy-800 px-3 py-2">
        <span className="inline-flex items-center gap-1 rounded-va-sm border border-navy-500 bg-navy-700 px-1.5 py-0.5 font-mono text-[10px] text-ink-2">
          <Server className="h-3 w-3" />
          {call.gatewayTarget}
        </span>
        <span className="font-mono text-xs font-semibold text-ink">{call.tool}</span>
        <span className="ml-auto flex items-center gap-2">
          <DecisionBadge decision={call.policy.decision} />
        </span>
      </div>

      {Object.keys(call.input).length > 0 ? (
        <table className="w-full border-b border-navy-700">
          <tbody>
            {Object.entries(call.input).map(([k, v]) => (
              <tr key={k} className="border-b border-navy-700/60 last:border-0">
                <td className="whitespace-nowrap px-3 py-1 font-mono text-[10px] text-ink-3">
                  {k}
                </td>
                <td className="w-full px-3 py-1 font-mono text-[10px] text-ink-2">
                  {fmtParam(v)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      <div className="px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink-3">
            Policy
          </span>
          {call.policy.decidingPolicyId ? (
            <IdChip tone={denied ? 'red' : 'teal'}>{call.policy.decidingPolicyId}</IdChip>
          ) : (
            <IdChip tone={denied ? 'red' : 'neutral'}>default-deny</IdChip>
          )}
          {call.policy.matched
            .filter((m) => m.policyId !== call.policy.decidingPolicyId)
            .map((m) => (
              <IdChip key={m.policyId} tone="neutral">
                {m.policyId} · {m.effect}
              </IdChip>
            ))}
        </div>
        <p className={clsx('mt-1.5 text-xs leading-relaxed', denied ? 'text-danger-400' : 'text-ink-2')}>
          {call.policy.reason}
        </p>

        {call.guardrailEvents.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {call.guardrailEvents.map((e, i) => (
              <GuardrailChip key={`${e.id}-${i}`} event={e} />
            ))}
          </div>
        ) : null}

        {call.apiResult ? (
          <p
            className={clsx(
              'mt-2 rounded-va-sm border px-2 py-1.5 font-mono text-[10px]',
              call.apiResult.ok
                ? 'border-navy-600 bg-navy-900 text-ink-2'
                : 'border-amber-500/40 bg-amber-500/5 text-amber-300',
            )}
          >
            api → {call.apiResult.summary}
            {typeof call.apiResult.retries === 'number' && call.apiResult.retries > 0
              ? ` · retries: ${call.apiResult.retries}`
              : ''}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-navy-700 bg-navy-900/60 px-3 py-1.5 font-mono text-[10px] text-ink-3">
        <span>{fmtMs(call.latencyMs)}</span>
        <span>call {fmtUsd(call.costUsd)}</span>
        <span className="ml-auto text-ink-2">session {fmtUsd(runningCostUsd)}</span>
      </div>
    </div>
  );
}

export function TraceTurnView({
  turn,
  index,
  costBeforeUsd,
  collapsed,
  onToggle,
}: {
  turn: TraceTurn;
  index: number;
  /** Session cost accumulated before this turn (for the running counter). */
  costBeforeUsd: number;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const sentiment = SENTIMENT_META[turn.sense.sentiment];
  let running = costBeforeUsd;

  return (
    <div className="animate-trace-in rounded-va-lg border border-navy-600 bg-navy-900">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
      >
        <span className="font-mono text-[10px] font-bold text-teal-400">T{index + 1}</span>
        <span className="min-w-0 flex-1 truncate text-xs text-ink-2">
          {turn.userInputPreview}
        </span>
        <span className="font-mono text-[10px] text-ink-4">{fmtTime(turn.timestamp)}</span>
        <ChevronDown
          className={clsx('h-4 w-4 text-ink-3 transition-transform', collapsed && '-rotate-90')}
        />
      </button>

      {!collapsed ? (
        <div className="relative border-t border-navy-700 px-3 py-3 pl-4">
          {/* pipeline rail */}
          <div className="absolute bottom-3 left-[22px] top-3 w-px bg-navy-600" aria-hidden />
          <div className="relative space-y-3">
            <GuardrailBand label="Content safety · input" layerLabel="L4" events={turn.inputGuardrails} />

            <section>
              <StageHeader icon={<Activity className="h-3 w-3" />} label="Sense" />
              <div className="ml-7 mt-1.5 space-y-1.5">
                <p className="font-mono text-xs text-ink">
                  intent: <span className="text-teal-300">{turn.sense.intent}</span>
                </p>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-ink-3">sentiment</span>
                  <span className={clsx('text-xs font-medium', sentiment.tone)}>
                    {sentiment.label}
                  </span>
                  <span className="ml-2 font-mono text-[10px] text-ink-3">confidence</span>
                  <span className="relative h-1.5 w-20 overflow-hidden rounded-full bg-navy-700">
                    <span
                      className="absolute inset-y-0 left-0 rounded-full bg-teal-500"
                      style={{ width: `${turn.sense.confidence * 100}%` }}
                    />
                  </span>
                  <span className="font-mono text-[10px] text-ink-2">
                    {(turn.sense.confidence * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </section>

            <section>
              <StageHeader icon={<ListOrdered className="h-3 w-3" />} label="Plan" />
              <ol className="ml-7 mt-1.5 space-y-1">
                {turn.plan.steps.map((s, i) => (
                  <li key={i} className="flex gap-2 text-xs text-ink-2">
                    <span className="font-mono text-[10px] text-ink-4">{i + 1}.</span>
                    {s}
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <StageHeader
                icon={<Wrench className="h-3 w-3" />}
                label="Act"
                detail={
                  turn.act.length === 0
                    ? 'no tool calls — nothing to govern, nothing at risk'
                    : `${turn.act.length} tool call${turn.act.length > 1 ? 's' : ''} via gateway`
                }
              />
              {turn.act.length > 0 ? (
                <div className="ml-7 mt-1.5 space-y-2">
                  {turn.act.map((call) => {
                    running += call.costUsd;
                    return <ToolCallCard key={call.id} call={call} runningCostUsd={running} />;
                  })}
                </div>
              ) : null}
            </section>

            <GuardrailBand
              label="Content safety · output"
              layerLabel="L5"
              events={turn.outputGuardrails}
            />

            <section>
              <StageHeader icon={<NotebookPen className="h-3 w-3" />} label="Reflect" />
              <div className="ml-7 mt-1.5 space-y-1">
                {turn.reflect.memoryWrites.length === 0 && turn.reflect.learnings.length === 0 ? (
                  <p className="text-xs text-ink-3">No memory writes this turn.</p>
                ) : (
                  <>
                    {turn.reflect.memoryWrites.map((m, i) => (
                      <p key={`m-${i}`} className="flex gap-2 text-xs text-ink-2">
                        <BrainCircuit className="mt-0.5 h-3 w-3 shrink-0 text-teal-400" />
                        <span>
                          <span className="font-mono text-[10px] text-ink-3">memory · </span>
                          {m}
                        </span>
                      </p>
                    ))}
                    {turn.reflect.learnings.map((l, i) => (
                      <p key={`l-${i}`} className="flex gap-2 text-xs text-ink-2">
                        <Activity className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                        <span>
                          <span className="font-mono text-[10px] text-ink-3">signal · </span>
                          {l}
                        </span>
                      </p>
                    ))}
                  </>
                )}
              </div>
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
