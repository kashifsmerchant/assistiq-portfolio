'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CopyMinus, CopyPlus, ScanSearch } from 'lucide-react';
import type { TraceTurn } from '@virtual-assistant/contracts';
import { fmtUsd } from '../../lib/format';
import { TraceTurnView } from './trace-turn';

/**
 * The Governance X-Ray: every turn's SENSE → PLAN → ACT → REFLECT pipeline
 * with live policy decisions and guardrail outcomes. Auto-scrolls as turns
 * stream in; turns collapse individually or all at once.
 */
export function TracePanel({ traces }: { traces: TraceTurn[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [traces.length]);

  const allCollapsed = traces.length > 0 && traces.every((t) => collapsedMap[t.turnId]);

  const costPrefix = useMemo(() => {
    const prefix: number[] = [];
    let sum = 0;
    for (const t of traces) {
      prefix.push(sum);
      sum += t.act.reduce((s, a) => s + a.costUsd, 0);
    }
    return { prefix, total: sum };
  }, [traces]);

  return (
    <div
      className="flex h-full min-h-0 flex-col rounded-va-lg border border-navy-600 bg-navy-950"
      data-testid="trace-panel"
    >
      <div className="flex items-center gap-2 border-b border-navy-600 px-3 py-2.5">
        <ScanSearch className="h-4 w-4 text-teal-400" />
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink">
            Agent Trace
          </p>
          <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-teal-400">
            Governance X-Ray
          </p>
        </div>
        <span className="ml-auto font-mono text-[10px] text-ink-3">
          session cost {fmtUsd(costPrefix.total)}
        </span>
        <button
          type="button"
          onClick={() =>
            setCollapsedMap(
              allCollapsed
                ? {}
                : Object.fromEntries(traces.map((t) => [t.turnId, true])),
            )
          }
          className="inline-flex items-center gap-1 rounded-va-sm border border-navy-500 bg-navy-800 px-2 py-1 font-mono text-[10px] text-ink-2 transition-colors hover:bg-navy-700"
          title={allCollapsed ? 'Expand all turns' : 'Collapse all turns'}
        >
          {allCollapsed ? <CopyPlus className="h-3 w-3" /> : <CopyMinus className="h-3 w-3" />}
          {allCollapsed ? 'Expand all' : 'Collapse all'}
        </button>
      </div>

      <div
        ref={scrollRef}
        className="scrollbar-thin min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3"
        data-testid="trace-scroll"
      >
        {traces.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <ScanSearch className="h-8 w-8 text-navy-500" />
            <p className="text-sm text-ink-3">
              Pick a scenario — every decision the agent makes lands here,
              <br />
              with the policy that decided it.
            </p>
          </div>
        ) : (
          traces.map((t, i) => (
            <TraceTurnView
              key={t.turnId}
              turn={t}
              index={i}
              costBeforeUsd={costPrefix.prefix[i] ?? 0}
              collapsed={Boolean(collapsedMap[t.turnId])}
              onToggle={() =>
                setCollapsedMap((m) => ({ ...m, [t.turnId]: !m[t.turnId] }))
              }
            />
          ))
        )}
      </div>
    </div>
  );
}
