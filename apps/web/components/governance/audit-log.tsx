'use client';

import { useEffect, useMemo, useState } from 'react';
import { Download, ListFilter } from 'lucide-react';
import type { AuditEvent, PolicyDecision } from '@virtual-assistant/contracts';
import { auditBus } from '../../lib/stores';
import { fmtMs, fmtTime, fmtUsd } from '../../lib/format';
import { DecisionBadge } from '../ui/badges';

type DecisionFilter = 'ALL' | PolicyDecision;

/**
 * Live audit-log explorer: subscribes to the shared in-memory audit bus
 * (every engine tool call emits exactly one event). Exports JSONL — the
 * contract validator guarantees the export is free of unmasked PII.
 */
export function AuditLogExplorer() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [decision, setDecision] = useState<DecisionFilter>('ALL');
  const [tool, setTool] = useState<string>('ALL');
  const [session, setSession] = useState<string>('ALL');

  useEffect(() => {
    setEvents(auditBus.getAll());
    const unsubscribe = auditBus.subscribe((e) => setEvents((prev) => [...prev, e]));
    return unsubscribe;
  }, []);

  const tools = useMemo(() => Array.from(new Set(events.map((e) => e.tool))).sort(), [events]);
  const sessions = useMemo(
    () => Array.from(new Set(events.map((e) => e.sessionId))).sort(),
    [events],
  );

  const filtered = events.filter(
    (e) =>
      (decision === 'ALL' || e.policyDecision === decision) &&
      (tool === 'ALL' || e.tool === tool) &&
      (session === 'ALL' || e.sessionId === session),
  );

  const exportJsonl = () => {
    const blob = new Blob([auditBus.toJsonl()], { type: 'application/x-ndjson' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `virtual-assistant-audit-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectCls =
    'rounded-va-sm border border-navy-500 bg-navy-800 px-2 py-1.5 font-mono text-[11px] text-ink-2 focus:border-teal-500/60 focus:outline-none';

  return (
    <section>
      <div className="flex flex-wrap items-center gap-2">
        <ListFilter className="h-4 w-4 text-ink-3" />
        <select
          value={decision}
          onChange={(e) => setDecision(e.target.value as DecisionFilter)}
          className={selectCls}
          aria-label="Filter by decision"
        >
          <option value="ALL">decision: all</option>
          <option value="ALLOW">ALLOW</option>
          <option value="DENY">DENY</option>
          <option value="LOG_ONLY">LOG_ONLY</option>
        </select>
        <select
          value={tool}
          onChange={(e) => setTool(e.target.value)}
          className={selectCls}
          aria-label="Filter by tool"
        >
          <option value="ALL">tool: all</option>
          {tools.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={session}
          onChange={(e) => setSession(e.target.value)}
          className={selectCls}
          aria-label="Filter by session"
        >
          <option value="ALL">session: all</option>
          {sessions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <span className="font-mono text-[11px] text-ink-3">
          {filtered.length} / {events.length} events
        </span>
        <button
          type="button"
          onClick={exportJsonl}
          disabled={events.length === 0}
          className="ml-auto inline-flex items-center gap-1.5 rounded-va-sm border border-teal-500/50 bg-teal-500/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-teal-300 transition-colors hover:bg-teal-500/20 disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          Export JSONL
        </button>
      </div>

      <div className="scrollbar-thin mt-3 overflow-x-auto rounded-va-md border border-navy-600">
        <table className="w-full min-w-[880px] font-mono text-[11px]">
          <thead>
            <tr className="border-b border-navy-600 bg-navy-850 text-left text-[10px] uppercase tracking-wider text-ink-3">
              <th className="px-3 py-2 font-medium">time</th>
              <th className="px-3 py-2 font-medium">eventId</th>
              <th className="px-3 py-2 font-medium">session</th>
              <th className="px-3 py-2 font-medium">tool</th>
              <th className="px-3 py-2 font-medium">decision</th>
              <th className="px-3 py-2 font-medium">guardrails</th>
              <th className="px-3 py-2 font-medium">card</th>
              <th className="px-3 py-2 text-right font-medium">latency</th>
              <th className="px-3 py-2 text-right font-medium">cost</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-ink-3">
                  No audit events match. Run a scenario on /demo — every tool call lands here
                  live.
                </td>
              </tr>
            ) : (
              [...filtered].reverse().map((e) => (
                <tr
                  key={e.eventId}
                  className="border-b border-navy-700/60 text-ink-2 last:border-0 hover:bg-navy-850"
                >
                  <td className="whitespace-nowrap px-3 py-1.5 text-ink-3">
                    {fmtTime(e.timestamp)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5">{e.eventId}</td>
                  <td className="whitespace-nowrap px-3 py-1.5">{e.sessionId}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-ink">{e.tool}</td>
                  <td className="whitespace-nowrap px-3 py-1.5">
                    <DecisionBadge decision={e.policyDecision} />
                  </td>
                  <td className="max-w-[220px] truncate px-3 py-1.5">
                    {e.guardrailTriggers.length > 0 ? e.guardrailTriggers.join(', ') : '—'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5">{e.cardIdMasked ?? '—'}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">{fmtMs(e.latencyMs)}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">{fmtUsd(e.costUsd)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 font-mono text-[10px] text-ink-4">
        Schema: eventId · sessionId · userIdHash · cardIdMasked · tool · policyDecision ·
        guardrailTriggers[] · latencyMs · costUsd · timestamp — full PAN/CVV/PIN/SSN are
        structurally forbidden.
      </p>
    </section>
  );
}
