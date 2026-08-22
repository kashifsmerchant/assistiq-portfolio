'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Eye, Info } from 'lucide-react';
import { SCENARIOS, type ScenarioId } from '@virtual-assistant/contracts';

export function ScenarioPicker({ onPick }: { onPick: (id: ScenarioId) => void }) {
  return (
    <div>
      <div className="mb-5">
        <h1 className="font-heading text-2xl font-bold text-ink">Pick a scenario</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-2">
          Six fully scripted member journeys. The chat is the product; the Agent Trace beside it
          is the point — every decision, policy, and guardrail, visible live.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SCENARIOS.map((s, i) => (
          <motion.button
            key={s.id}
            type="button"
            data-testid={`scenario-${s.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: 0.35, ease: 'easeOut' }}
            onClick={() => onPick(s.id)}
            className="group flex flex-col rounded-va-lg border border-navy-600 bg-navy-800 p-4 text-left shadow-card transition-colors hover:border-teal-500/60"
          >
            <div className="flex items-center gap-2">
              <span className="rounded-va-sm border border-teal-500/50 bg-teal-500/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-teal-300">
                {s.id}
              </span>
              <h2 className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{s.title}</h2>
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-400" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-2">{s.subtitle}</p>
            <div className="mt-3 flex items-center gap-1.5">
              <span className="rounded-full border border-danger-500/40 bg-danger-500/5 px-2 py-0.5 font-mono text-[10px] text-danger-400 line-through decoration-danger-500/60">
                {s.before}
              </span>
              <ArrowRight className="h-3 w-3 text-ink-4" />
              <span className="rounded-full border border-teal-500/50 bg-teal-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-teal-300">
                {s.after}
              </span>
            </div>
            <p className="mt-3 flex items-start gap-1.5 border-t border-navy-700 pt-3 text-[11px] leading-relaxed text-ink-3">
              <Eye className="mt-px h-3.5 w-3.5 shrink-0 text-amber-400" />
              {s.highlight}
            </p>
            {s.seed.seedNote ? (
              <p className="mt-2 flex items-start gap-1.5 rounded-va-md border border-amber-500/30 bg-amber-500/5 px-2.5 py-2 text-[11px] leading-relaxed text-amber-300/90">
                <Info className="mt-px h-3.5 w-3.5 shrink-0" />
                Seeded: {s.seed.seedNote}
              </p>
            ) : null}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
