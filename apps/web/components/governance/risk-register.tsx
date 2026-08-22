import {
  REASSESSMENT_TRIGGERS,
  RISK_DIMENSIONS,
  RISK_REGISTER,
  TIER_CONTROLS,
  type RiskTier,
} from '@virtual-assistant/contracts';
import { TierBadge } from '../ui/badges';

const TIER_ORDER: RiskTier[] = ['ART-1', 'ART-2', 'ART-3'];

/** AI Risk Tiering 3.0 — the canonical register plus the tier-drives-controls narrative. */
export function RiskRegister() {
  return (
    <section className="space-y-6">
      <div className="rounded-va-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3">
        <p className="text-sm leading-relaxed text-ink">
          <span className="font-semibold text-amber-300">Tier drives controls.</span> The Card
          Agent&rsquo;s ART-1 rating is why it gets the full 26-guardrail stack, 7-layer
          enforcement, consent capture, kill switch, and a phased shadow→canary→ramp rollout —
          while the ART-3 Knowledge Agent ships with a lighter control set (grounding + citations
          + audit).
        </p>
      </div>

      <div className="scrollbar-thin overflow-x-auto rounded-va-md border border-navy-600">
        <table className="w-full min-w-[880px] text-sm">
          <thead>
            <tr className="border-b border-navy-600 bg-navy-850 text-left font-mono text-[10px] uppercase tracking-wider text-ink-3">
              <th className="px-3 py-2 font-medium">component</th>
              {RISK_DIMENSIONS.map((d) => (
                <th key={d.key} className="px-3 py-2 font-medium">
                  {d.name}
                </th>
              ))}
              <th className="px-3 py-2 text-right font-medium">total</th>
              <th className="px-3 py-2 font-medium">tier</th>
            </tr>
          </thead>
          <tbody>
            {RISK_REGISTER.map((row) => (
              <tr key={row.component} className="border-b border-navy-700/60 last:border-0 hover:bg-navy-850">
                <td className="px-3 py-2.5 font-medium text-ink">{row.component}</td>
                {(
                  [row.inherentRisk, row.autonomy, row.actionImpact, row.infoClass, row.scale] as const
                ).map((cell, i) => (
                  <td key={i} className="whitespace-nowrap px-3 py-2.5 text-xs text-ink-2">
                    {cell.label}{' '}
                    <span className="font-mono text-[10px] text-ink-4">({cell.score})</span>
                  </td>
                ))}
                <td className="px-3 py-2.5 text-right font-mono text-sm font-bold text-ink">
                  {row.total}
                </td>
                <td className="px-3 py-2.5">
                  <TierBadge tier={row.tier} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="font-mono text-[10px] text-ink-4">
        Tier mapping: total ≥ 20 → ART-1 (maximum controls) · 15–19 → ART-2 · ≤ 14 → ART-3.
      </p>

      <div className="grid gap-3 lg:grid-cols-3">
        {TIER_ORDER.map((tier) => (
          <div key={tier} className="rounded-va-lg border border-navy-600 bg-navy-800 px-4 py-3.5 shadow-card">
            <TierBadge tier={tier} />
            <p className="mt-2 text-sm leading-relaxed text-ink-2">{TIER_CONTROLS[tier]}</p>
          </div>
        ))}
      </div>

      <div className="rounded-va-md border border-navy-600 bg-navy-850 px-4 py-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-ink-3">
          Re-assessment triggers
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {REASSESSMENT_TRIGGERS.map((t) => (
            <span
              key={t}
              className="rounded-full border border-navy-500 bg-navy-700 px-2.5 py-1 text-xs text-ink-2"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
