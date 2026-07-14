'use client';

import { useState } from 'react';
import { clsx } from 'clsx';
import { AlertTriangle, Power, ShieldOff } from 'lucide-react';
import { useGovernanceStore } from '../../lib/stores';

/**
 * The emergency kill switch (P-007). Deliberately guarded: flip → explicit
 * confirm. Arming enables an unconditional forbid on
 * cards-mcp___report_lost_stolen for every live AND future demo session.
 */
export function KillSwitchPanel() {
  const killSwitchEnabled = useGovernanceStore((s) => s.killSwitchEnabled);
  const setKillSwitch = useGovernanceStore((s) => s.setKillSwitch);
  const [pendingArm, setPendingArm] = useState(false);

  return (
    <section className="mx-auto max-w-2xl">
      <div
        className={clsx(
          'overflow-hidden rounded-aiq-lg border-2 shadow-card transition-colors',
          killSwitchEnabled
            ? 'border-danger-500/80 bg-danger-500/5 shadow-glow-deny'
            : 'border-navy-500 bg-navy-800',
        )}
      >
        <div
          className={clsx(
            'flex items-center gap-3 border-b px-5 py-4',
            killSwitchEnabled ? 'border-danger-500/40 bg-danger-500/10' : 'border-navy-600 bg-navy-850',
          )}
        >
          <ShieldOff
            className={clsx('h-6 w-6', killSwitchEnabled ? 'text-danger-400' : 'text-ink-3')}
          />
          <div>
            <h3 className="font-heading text-lg font-bold text-ink">Emergency kill switch</h3>
            <p className="font-mono text-[11px] text-ink-3">
              P-007 · unconditional forbid · cards-mcp___report_lost_stolen
            </p>
          </div>
          <span
            className={clsx(
              'ml-auto rounded-aiq-md border-2 px-3 py-1.5 font-mono text-sm font-bold tracking-widest',
              killSwitchEnabled
                ? 'border-danger-500 bg-danger-500/15 text-danger-400 animate-pulse-deny'
                : 'border-navy-500 bg-navy-900 text-ink-3',
            )}
          >
            {killSwitchEnabled ? 'ARMED' : 'DISARMED'}
          </span>
        </div>

        <div className="px-5 py-4">
          <p className="text-sm leading-relaxed text-ink-2">
            When armed, every lost/stolen report — in-flight sessions included — is denied at the
            gateway with a visible, explained DENY. Mean-time-to-disable is a release-gate metric:
            the canary phase validates ≤ 5 minutes.
          </p>

          {!killSwitchEnabled && !pendingArm ? (
            <button
              type="button"
              data-testid="kill-switch-arm"
              onClick={() => setPendingArm(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-aiq-md border-2 border-danger-500/60 bg-danger-500/10 px-4 py-2.5 font-heading text-sm font-bold text-danger-400 transition-colors hover:bg-danger-500/20"
            >
              <Power className="h-4 w-4" />
              Arm kill switch…
            </button>
          ) : null}

          {!killSwitchEnabled && pendingArm ? (
            <div className="mt-4 rounded-aiq-md border border-danger-500/50 bg-danger-500/10 px-4 py-3.5">
              <p className="flex items-start gap-2 text-sm font-medium text-danger-400">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Confirm: enable P-007 and deny ALL card lost/stolen reports, effective
                immediately across live sessions?
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  data-testid="kill-switch-confirm"
                  onClick={() => {
                    setKillSwitch(true);
                    setPendingArm(false);
                  }}
                  className="rounded-aiq-md bg-danger-500 px-4 py-2 font-heading text-sm font-bold text-navy-950 transition-colors hover:bg-danger-400"
                >
                  Yes — arm P-007
                </button>
                <button
                  type="button"
                  onClick={() => setPendingArm(false)}
                  className="rounded-aiq-md border border-navy-500 bg-navy-700 px-4 py-2 text-sm text-ink-2 transition-colors hover:bg-navy-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}

          {killSwitchEnabled ? (
            <button
              type="button"
              data-testid="kill-switch-disarm"
              onClick={() => setKillSwitch(false)}
              className="mt-4 inline-flex items-center gap-2 rounded-aiq-md border border-teal-500/50 bg-teal-500/10 px-4 py-2.5 font-heading text-sm font-bold text-teal-300 transition-colors hover:bg-teal-500/20"
            >
              <Power className="h-4 w-4" />
              Disarm — restore normal policy evaluation
            </button>
          ) : null}
        </div>

        <div className="border-t border-navy-600 bg-navy-900 px-5 py-3">
          <p className="font-mono text-[10px] leading-relaxed text-ink-3">
            Wiring: this toggle sets P-007 enabled=true in the shared governance store →
            applied to live demo sessions via updateConfig AND to every new session at creation.
            Try it: arm here, then attempt a lost-card report in /demo S2.
          </p>
        </div>
      </div>
    </section>
  );
}
