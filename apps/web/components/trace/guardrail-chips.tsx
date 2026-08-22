'use client';

import { clsx } from 'clsx';
import { Check, Flame } from 'lucide-react';
import type { GuardrailEvent } from '@virtual-assistant/contracts';
import { LayerBadge } from '../ui/badges';

const firedTone = (action: GuardrailEvent['action']): string => {
  switch (action) {
    case 'DENY':
    case 'HALT':
      return 'border-danger-500/60 bg-danger-500/10 text-danger-400';
    case 'BLOCK':
    case 'MASK':
    case 'ESCALATE':
      return 'border-amber-500/60 bg-amber-500/10 text-amber-300';
    case 'LOG':
    default:
      return 'border-ink-4 bg-navy-700 text-logonly';
  }
};

/** One guardrail check chip: layer badge + id + passed/fired state. */
export function GuardrailChip({ event }: { event: GuardrailEvent }) {
  return (
    <span
      title={event.detail}
      className={clsx(
        'inline-flex items-center gap-1 rounded-va-sm border px-1.5 py-0.5 font-mono text-[10px]',
        event.status === 'passed'
          ? 'border-navy-600 bg-navy-800 text-ink-3'
          : firedTone(event.action),
      )}
    >
      <LayerBadge layer={event.layer} className="border-0 bg-transparent p-0 text-[9px]" />
      {event.id}
      {event.status === 'passed' ? (
        <Check className="h-3 w-3 text-teal-500" />
      ) : (
        <>
          <Flame className="h-3 w-3" />
          {event.action ?? 'FIRED'}
        </>
      )}
    </span>
  );
}

/** L4/L5 content-safety band shown above/below the ACT stage. */
export function GuardrailBand({
  label,
  layerLabel,
  events,
}: {
  label: string;
  layerLabel: 'L4' | 'L5';
  events: GuardrailEvent[];
}) {
  if (events.length === 0) return null;
  const anyFired = events.some((e) => e.status === 'fired');
  return (
    <div
      className={clsx(
        'rounded-va-md border px-2.5 py-2',
        anyFired
          ? layerLabel === 'L4'
            ? 'border-amber-500/50 bg-amber-500/5'
            : 'border-danger-500/50 bg-danger-500/5'
          : 'border-navy-600 bg-navy-850',
      )}
    >
      <p className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-ink-3">
        {layerLabel} · {label}
      </p>
      <div className="flex flex-wrap gap-1">
        {events.map((e, i) => (
          <GuardrailChip key={`${e.id}-${i}`} event={e} />
        ))}
      </div>
      {events
        .filter((e) => e.status === 'fired')
        .map((e, i) => (
          <p key={`${e.id}-detail-${i}`} className="mt-1.5 text-xs leading-relaxed text-ink-2">
            {e.detail}
          </p>
        ))}
    </div>
  );
}
