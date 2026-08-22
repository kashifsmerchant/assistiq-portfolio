'use client';

import { clsx } from 'clsx';
import { Scale } from 'lucide-react';
import {
  BASELINE_POLICIES,
  CANONICAL_POLICIES,
  EVALUATION_SEMANTICS,
  type PolicyDef,
} from '@virtual-assistant/contracts';
import { useGovernanceStore } from '../../lib/stores';
import { IdChip } from '../ui/badges';

function PolicyCard({ policy, killSwitchEnabled }: { policy: PolicyDef; killSwitchEnabled: boolean }) {
  // P-007's live enabled state is owned by the kill switch.
  const enabled = policy.id === 'P-007' ? killSwitchEnabled : policy.enabled;
  const forbid = policy.effect === 'forbid';
  return (
    <article
      className={clsx(
        'overflow-hidden rounded-va-lg border bg-navy-800 shadow-card',
        policy.id === 'P-007' && enabled
          ? 'border-danger-500/70 shadow-glow-deny'
          : 'border-navy-600',
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5 border-b border-navy-600 bg-navy-850 px-4 py-2.5">
        <span className="font-mono text-sm font-bold text-ink">{policy.id}</span>
        <IdChip tone={forbid ? 'red' : 'teal'}>{policy.effect}</IdChip>
        <IdChip tone={enabled ? 'teal' : 'neutral'}>
          {enabled ? 'enabled' : 'disabled'}
        </IdChip>
        <IdChip tone={policy.validationMode === 'enforce' ? 'amber' : 'neutral'}>
          {policy.validationMode}
        </IdChip>
        {policy.id === 'P-007' && enabled ? (
          <span className="ml-auto font-mono text-[10px] font-bold text-danger-400">
            ARMED VIA KILL SWITCH
          </span>
        ) : null}
      </div>
      <div className="grid gap-0 lg:grid-cols-2">
        <div className="border-b border-navy-700 px-4 py-3 lg:border-b-0 lg:border-r">
          <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink-3">
            Plain English
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{policy.plainEnglish}</p>
          <div className="mt-2.5 flex flex-wrap gap-1">
            {policy.tools.map((t) => (
              <span key={t} className="rounded-va-sm bg-navy-900 px-1.5 py-0.5 font-mono text-[10px] text-ink-3">
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="bg-navy-900 px-4 py-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink-3">
            Cedar-style source
          </p>
          <pre className="scrollbar-thin mt-1.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-teal-300/90">
            {policy.cedarSource}
          </pre>
        </div>
      </div>
    </article>
  );
}

/** Renders the same policy objects the engine evaluates — policy-as-code, provably. */
export function PolicyViewer() {
  const killSwitchEnabled = useGovernanceStore((s) => s.killSwitchEnabled);

  return (
    <section className="space-y-6">
      <div className="flex items-start gap-3 rounded-va-lg border border-teal-500/40 bg-teal-500/5 px-4 py-3">
        <Scale className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-teal-400">
            Evaluation semantics
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink">{EVALUATION_SEMANTICS}</p>
          <p className="mt-1.5 text-xs text-ink-3">
            This console renders the very same policy objects the engine evaluates — what you see
            is what runs.
          </p>
        </div>
      </div>

      <div>
        <h3 className="font-heading text-lg font-bold text-ink">
          Canonical card-workflow policies · P-001…P-007
        </h3>
        <div className="mt-3 space-y-3">
          {CANONICAL_POLICIES.map((p) => (
            <PolicyCard key={p.id} policy={p} killSwitchEnabled={killSwitchEnabled} />
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-heading text-lg font-bold text-ink">
          Baseline scoped permits · P-101…P-107
        </h3>
        <p className="mt-1 text-sm text-ink-2">
          Default-deny means every tool a scenario touches needs an explicit permit — the
          non-card domains earn theirs here.
        </p>
        <div className="mt-3 space-y-3">
          {BASELINE_POLICIES.map((p) => (
            <PolicyCard key={p.id} policy={p} killSwitchEnabled={killSwitchEnabled} />
          ))}
        </div>
      </div>
    </section>
  );
}
