'use client';

import Link from 'next/link';
import { clsx } from 'clsx';
import { ShieldOff, UserCog, Zap } from 'lucide-react';
import { useDemoStore, useGovernanceStore } from '../../lib/stores';

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative h-5 w-9 shrink-0 rounded-full border transition-colors',
        checked ? 'border-amber-500/70 bg-amber-500/40' : 'border-navy-500 bg-navy-700',
      )}
    >
      <span
        className={clsx(
          'absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all',
          checked ? 'left-[18px] bg-amber-400' : 'left-0.5 bg-ink-3',
        )}
      />
    </button>
  );
}

/**
 * Demo failure-injection toggles. The profile-change toggle patches the live
 * session (P-004 lockout via the LockoutResolver); the kill switch is owned
 * by the governance console and only read here.
 */
export function TogglesPanel({ liveModeAvailable }: { liveModeAvailable: boolean }) {
  const { profileChangedRecently, setProfileChangedRecently } = useDemoStore();
  const killSwitchEnabled = useGovernanceStore((s) => s.killSwitchEnabled);

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-aiq-md border border-navy-600 bg-navy-850 px-3 py-2">
      <label className="flex cursor-pointer items-center gap-2">
        <UserCog className="h-3.5 w-3.5 text-ink-3" />
        <span className="text-xs text-ink-2">Simulate: profile changed 30 min ago</span>
        <Switch
          checked={profileChangedRecently}
          onChange={setProfileChangedRecently}
          label="Simulate profile changed 30 minutes ago"
        />
      </label>

      <Link
        href="/governance"
        className="flex items-center gap-2"
        title="Kill switch is armed from the governance console"
      >
        <ShieldOff
          className={clsx('h-3.5 w-3.5', killSwitchEnabled ? 'text-danger-400' : 'text-ink-3')}
        />
        <span className="text-xs text-ink-2">Kill switch</span>
        <span
          className={clsx(
            'rounded-aiq-sm border px-1.5 py-0.5 font-mono text-[10px] font-bold',
            killSwitchEnabled
              ? 'border-danger-500/60 bg-danger-500/10 text-danger-400 animate-pulse-deny'
              : 'border-navy-500 bg-navy-700 text-ink-3',
          )}
        >
          {killSwitchEnabled ? 'ARMED · P-007' : 'DISARMED'}
        </span>
      </Link>

      {liveModeAvailable ? (
        <span
          className="ml-auto flex items-center gap-1.5 font-mono text-[10px] text-teal-400"
          title="ANTHROPIC_API_KEY detected server-side — live provider available behind /api/agent. Mock remains the default."
        >
          <Zap className="h-3 w-3" />
          Live mode available
        </span>
      ) : null}
    </div>
  );
}
