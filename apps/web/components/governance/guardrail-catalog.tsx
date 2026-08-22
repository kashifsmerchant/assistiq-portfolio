'use client';

import { clsx } from 'clsx';
import { Flame } from 'lucide-react';
import { GUARDRAIL_CATALOG, type GuardrailCategory } from '@virtual-assistant/contracts';
import { useGovernanceStore } from '../../lib/stores';
import { IdChip, LayerBadge } from '../ui/badges';

const CATEGORY_TONE: Record<GuardrailCategory, string> = {
  Authorization: 'border-teal-500/40 bg-teal-500/5 text-teal-300',
  'Destructive-Action': 'border-amber-500/40 bg-amber-500/5 text-amber-300',
  'PII-PHI': 'border-danger-500/40 bg-danger-500/5 text-danger-400',
  'Grounding & Hallucination': 'border-navy-400 bg-navy-700/60 text-ink-2',
  'Abuse & Velocity': 'border-amber-500/40 bg-amber-500/5 text-amber-300',
  Operational: 'border-navy-400 bg-navy-700/60 text-ink-2',
};

/** All 26 guardrails with live fired counts tallied from session traces. */
export function GuardrailCatalog() {
  const firedCounts = useGovernanceStore((s) => s.firedCounts);
  const totalFired = Object.values(firedCounts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <section>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-sm text-ink-2">
          The card lost/stolen → replacement workflow ships with{' '}
          <span className="font-semibold text-ink">26 guardrails across 7 layers</span> — every
          one is a real code path in the engine.
        </p>
        <span className="ml-auto font-mono text-[11px] text-ink-3">
          fired this session: <span className="font-bold text-amber-400">{totalFired}</span>
        </span>
      </div>

      <div className="scrollbar-thin mt-3 overflow-x-auto rounded-va-md border border-navy-600">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-navy-600 bg-navy-850 text-left font-mono text-[10px] uppercase tracking-wider text-ink-3">
              <th className="px-3 py-2 font-medium">id</th>
              <th className="px-3 py-2 font-medium">guardrail</th>
              <th className="px-3 py-2 font-medium">layer</th>
              <th className="px-3 py-2 font-medium">mechanism</th>
              <th className="px-3 py-2 font-medium">category</th>
              <th className="px-3 py-2 text-right font-medium">fired</th>
            </tr>
          </thead>
          <tbody>
            {GUARDRAIL_CATALOG.map((g) => {
              const fired = firedCounts[g.id] ?? 0;
              return (
                <tr
                  key={g.id}
                  className={clsx(
                    'border-b border-navy-700/60 last:border-0',
                    fired > 0 ? 'bg-amber-500/5' : 'hover:bg-navy-850',
                  )}
                >
                  <td className="whitespace-nowrap px-3 py-2">
                    <IdChip tone={fired > 0 ? 'amber' : 'neutral'}>{g.id}</IdChip>
                  </td>
                  <td className="px-3 py-2 text-ink">{g.title}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className="inline-flex gap-1">
                      <LayerBadge layer={g.layer} />
                      {g.alsoLayers?.map((l) => <LayerBadge key={l} layer={l} />)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs leading-relaxed text-ink-2">{g.mechanism}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span
                      className={clsx(
                        'rounded-va-sm border px-1.5 py-0.5 text-[10px] font-medium',
                        CATEGORY_TONE[g.category],
                      )}
                    >
                      {g.category}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-xs">
                    {fired > 0 ? (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                        <Flame className="h-3 w-3" />
                        {fired}
                      </span>
                    ) : (
                      <span className="text-ink-4">0</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-3">
        Fired counts tally live from the Governance X-Ray traces in this browser session — run S3
        on /demo and watch them climb.
      </p>
    </section>
  );
}
