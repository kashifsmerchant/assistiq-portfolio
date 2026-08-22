import { clsx } from 'clsx';
import type { LayerId, PolicyDecision, RiskTier } from '@virtual-assistant/contracts';
import { LAYERS } from '@virtual-assistant/contracts';

/** Semantic decision badge: ALLOW=teal · DENY=red · LOG_ONLY=slate (BLOCK=amber via GuardrailNotice). */
export function DecisionBadge({
  decision,
  className,
}: {
  decision: PolicyDecision;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-va-sm border px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-wide',
        decision === 'ALLOW' && 'border-teal-500/50 bg-teal-500/10 text-allow',
        decision === 'DENY' && 'border-danger-500/50 bg-danger-500/10 text-deny',
        decision === 'LOG_ONLY' && 'border-ink-4 bg-navy-700/60 text-logonly',
        className,
      )}
    >
      {decision}
    </span>
  );
}

/** L1–L7 layer badge with tooltip-style title. */
export function LayerBadge({ layer, className }: { layer: LayerId; className?: string }) {
  const meta = LAYERS[layer];
  return (
    <span
      title={`${layer} ${meta.name} — ${meta.enforcement}`}
      className={clsx(
        'inline-flex items-center rounded-va-sm border border-navy-500 bg-navy-700 px-1 py-px font-mono text-[10px] font-bold text-ink-2',
        className,
      )}
    >
      {layer}
    </span>
  );
}

export function TierBadge({ tier, className }: { tier: RiskTier; className?: string }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-va-sm border px-1.5 py-0.5 font-mono text-[11px] font-bold',
        tier === 'ART-1' && 'border-danger-500/60 bg-danger-500/10 text-danger-400',
        tier === 'ART-2' && 'border-amber-500/60 bg-amber-500/10 text-amber-400',
        tier === 'ART-3' && 'border-teal-500/60 bg-teal-500/10 text-teal-400',
        className,
      )}
    >
      {tier}
    </span>
  );
}

/** Generic mono id chip (policy ids, guardrail ids, chunk ids). */
export function IdChip({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'teal' | 'amber' | 'red';
  className?: string;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-va-sm border px-1.5 py-0.5 font-mono text-[11px]',
        tone === 'neutral' && 'border-navy-500 bg-navy-700/70 text-ink-2',
        tone === 'teal' && 'border-teal-500/50 bg-teal-500/10 text-teal-300',
        tone === 'amber' && 'border-amber-500/50 bg-amber-500/10 text-amber-300',
        tone === 'red' && 'border-danger-500/50 bg-danger-500/10 text-danger-400',
        className,
      )}
    >
      {children}
    </span>
  );
}
