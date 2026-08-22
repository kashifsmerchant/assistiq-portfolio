'use client';

import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { LayoutGrid, PanelRightClose, PanelRightOpen, RotateCcw } from 'lucide-react';
import { scenarioById, type ScenarioId } from '@virtual-assistant/contracts';
import { ChatPanel } from '../../../components/demo/chat-panel';
import { ScenarioPicker } from '../../../components/demo/scenario-picker';
import { TogglesPanel } from '../../../components/demo/toggles-panel';
import { TracePanel } from '../../../components/trace/trace-panel';
import { useDemoStore } from '../../../lib/stores';

const isScenarioId = (v: string | null): v is ScenarioId =>
  v !== null && ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'].includes(v);

export default function DemoPage() {
  const { scenarioId, traces, startScenario, reset } = useDemoStore();
  const [traceOpen, setTraceOpen] = useState(true);
  const [liveModeAvailable, setLiveModeAvailable] = useState(false);

  // Deep link: /demo?scenario=S3 starts that scenario directly (demo script,
  // README links, and the screenshot harness all rely on this).
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('scenario');
    if (isScenarioId(param) && useDemoStore.getState().scenarioId === null) {
      void useDemoStore.getState().startScenario(param);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/agent')
      .then((r) => (r.ok ? r.json() : { available: false }))
      .then((d: { available?: boolean }) => {
        if (!cancelled) setLiveModeAvailable(Boolean(d.available));
      })
      .catch(() => {
        /* mock mode is the default; the indicator simply stays hidden */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const pick = (id: ScenarioId) => void startScenario(id);

  return (
    <main className="mx-auto flex h-[calc(100vh-3.5rem)] max-w-[1600px] flex-col gap-3 px-4 py-4 sm:px-6">
      {scenarioId === null ? (
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto pb-6">
          <ScenarioPicker onPick={pick} />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-va-sm border border-teal-500/50 bg-teal-500/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-teal-300">
              {scenarioId}
            </span>
            <h1 className="min-w-0 truncate font-heading text-base font-bold text-ink">
              {scenarioById(scenarioId).title}
            </h1>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-va-sm border border-navy-500 bg-navy-800 px-2.5 py-1.5 text-xs text-ink-2 transition-colors hover:bg-navy-700"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Scenarios
              </button>
              <button
                type="button"
                onClick={() => void startScenario(scenarioId)}
                className="inline-flex items-center gap-1.5 rounded-va-sm border border-navy-500 bg-navy-800 px-2.5 py-1.5 text-xs text-ink-2 transition-colors hover:bg-navy-700"
                title="Restart this scenario"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => setTraceOpen((v) => !v)}
                className={clsx(
                  'inline-flex items-center gap-1.5 rounded-va-sm border px-2.5 py-1.5 text-xs transition-colors',
                  traceOpen
                    ? 'border-teal-500/50 bg-teal-500/10 text-teal-300 hover:bg-teal-500/20'
                    : 'border-navy-500 bg-navy-800 text-ink-2 hover:bg-navy-700',
                )}
                title={traceOpen ? 'Clean demo — hide the trace' : 'Show the Governance X-Ray'}
              >
                {traceOpen ? (
                  <PanelRightClose className="h-3.5 w-3.5" />
                ) : (
                  <PanelRightOpen className="h-3.5 w-3.5" />
                )}
                {traceOpen ? 'Clean demo' : 'Show trace'}
              </button>
            </div>
          </div>

          <TogglesPanel liveModeAvailable={liveModeAvailable} />

          <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
            <div
              className={clsx(
                'min-h-[24rem] min-w-0 flex-1 lg:min-h-0',
                traceOpen ? 'lg:basis-[55%]' : 'lg:basis-full',
              )}
            >
              <ChatPanel />
            </div>
            {traceOpen ? (
              <div className="min-h-[24rem] min-w-0 flex-1 lg:min-h-0 lg:basis-[45%]">
                <TracePanel traces={traces} />
              </div>
            ) : null}
          </div>
        </>
      )}
    </main>
  );
}
