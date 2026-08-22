'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { clsx } from 'clsx';
import { ShieldOff } from 'lucide-react';
import { PRODUCT_NAME } from '@virtual-assistant/contracts';
import { useGovernanceStore } from '../lib/stores';

const LINKS = [
  { href: '/demo', label: 'Demo' },
  { href: '/governance', label: 'Governance' },
  { href: '/evals', label: 'Evals' },
  { href: '/journeys', label: 'Journeys' },
  { href: '/architecture', label: 'Architecture' },
] as const;

export function SiteNav() {
  const pathname = usePathname();
  const killSwitchEnabled = useGovernanceStore((s) => s.killSwitchEnabled);
  const hydrate = useGovernanceStore((s) => s.hydrate);

  // SSR-safe kill-switch rehydration from sessionStorage (Plan A2).
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <header className="sticky top-0 z-40 border-b border-navy-600 bg-navy-950/90 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-1 gap-y-1 px-4 py-2.5 sm:px-6">
        <Link href="/" className="mr-3 flex items-baseline gap-2">
          <span className="font-heading text-lg font-bold tracking-tight text-ink">
            Virtual <span className="text-teal-400">Assistant</span>
          </span>
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.25em] text-ink-4 sm:inline">
            on Agentic Platform
          </span>
        </Link>
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={clsx(
              'rounded-va-sm px-2.5 py-1.5 text-sm transition-colors',
              pathname === l.href
                ? 'bg-navy-700 font-semibold text-teal-300'
                : 'text-ink-2 hover:bg-navy-800 hover:text-ink',
            )}
          >
            {l.label}
          </Link>
        ))}
        {killSwitchEnabled ? (
          <Link
            href="/governance"
            className="ml-auto flex items-center gap-1.5 rounded-va-sm border border-danger-500/60 bg-danger-500/10 px-2 py-1 font-mono text-[10px] font-bold text-danger-400 animate-pulse-deny"
            title={`${PRODUCT_NAME} kill switch is armed — P-007 forbids all lost/stolen reports`}
          >
            <ShieldOff className="h-3 w-3" />
            KILL SWITCH ARMED
          </Link>
        ) : null}
      </nav>
    </header>
  );
}
