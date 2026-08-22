'use client';

import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import {
  BellRing,
  FileTerminal,
  Layers3,
  Power,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { AuditLogExplorer } from '../../../components/governance/audit-log';
import { GuardrailCatalog } from '../../../components/governance/guardrail-catalog';
import { KillSwitchPanel } from '../../../components/governance/kill-switch';
import { PolicyViewer } from '../../../components/governance/policy-viewer';
import { RiskRegister } from '../../../components/governance/risk-register';
import { AlarmsPanel } from '../../../components/governance/alarms';

const TABS = [
  { id: 'audit', label: 'Audit log', icon: <FileTerminal className="h-3.5 w-3.5" /> },
  { id: 'guardrails', label: 'Guardrails', icon: <ShieldCheck className="h-3.5 w-3.5" /> },
  { id: 'policies', label: 'Policies', icon: <Scale className="h-3.5 w-3.5" /> },
  { id: 'kill-switch', label: 'Kill switch', icon: <Power className="h-3.5 w-3.5" /> },
  { id: 'risk', label: 'Risk tiers', icon: <Layers3 className="h-3.5 w-3.5" /> },
  { id: 'alarms', label: 'Alarms', icon: <BellRing className="h-3.5 w-3.5" /> },
] as const;

type TabId = (typeof TABS)[number]['id'];

const isTabId = (v: string | null): v is TabId =>
  v !== null && TABS.some((t) => t.id === v);

export default function GovernancePage() {
  const [tab, setTab] = useState<TabId>('audit');

  // Deep link: /governance?tab=kill-switch opens that section directly
  // (demo script and the screenshot harness rely on this).
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (isTabId(param)) setTab(param);
  }, []);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-teal-400">
          Agentic Platform · policy-as-code
        </p>
        <h1 className="mt-1 font-heading text-3xl font-bold text-ink">Governance console</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
          The operator&rsquo;s view of the same enforcement stack the member never sees: the live
          audit trail, the 26-guardrail catalog, the policy inventory the engine actually
          evaluates, the emergency kill switch, and the risk-tier register that decided all of it.
        </p>
      </header>

      <nav
        className="scrollbar-thin sticky top-[3.3rem] z-30 -mx-4 mt-6 overflow-x-auto border-b border-navy-600 bg-navy-900/95 px-4 backdrop-blur sm:-mx-6 sm:px-6"
        aria-label="Governance sections"
      >
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`governance-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={clsx(
                'inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm transition-colors',
                tab === t.id
                  ? 'border-teal-400 font-semibold text-teal-300'
                  : 'border-transparent text-ink-2 hover:text-ink',
              )}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <div className="mt-6">
        {tab === 'audit' ? <AuditLogExplorer /> : null}
        {tab === 'guardrails' ? <GuardrailCatalog /> : null}
        {tab === 'policies' ? <PolicyViewer /> : null}
        {tab === 'kill-switch' ? <KillSwitchPanel /> : null}
        {tab === 'risk' ? <RiskRegister /> : null}
        {tab === 'alarms' ? <AlarmsPanel /> : null}
      </div>
    </main>
  );
}
