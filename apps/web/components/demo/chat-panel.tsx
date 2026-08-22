'use client';

import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { CheckCheck, CreditCard, Loader2, SendHorizonal } from 'lucide-react';
import type { UserTurnInput } from '@virtual-assistant/contracts';
import { PRODUCT_NAME, maskedPan, scenarioById } from '@virtual-assistant/contracts';
import { cardById, memberById } from '@virtual-assistant/mock-apis';
import { useDemoStore } from '../../lib/stores';
import { A2UIRenderer } from '../a2ui/renderer';

function MemberHeader() {
  const penny = memberById('mem-penny');
  return (
    <div className="flex items-center gap-3 border-b border-navy-600 bg-navy-850 px-4 py-2.5">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 font-heading text-xs font-bold text-ink">
        PA
        <span
          className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-navy-850 bg-teal-400"
          title="Authenticated session"
        />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">{penny.name}</p>
        <p className="truncate text-[11px] text-ink-3">
          {penny.role} · HSA + LFSA + DCFSA
        </p>
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        {penny.cardIds.map((id) => {
          const c = cardById(id);
          return (
            <span
              key={id}
              title={`${c.label} — ${c.status}`}
              className={clsx(
                'inline-flex items-center gap-1 rounded-va-sm border px-1.5 py-0.5 font-mono text-[10px]',
                c.status === 'ACTIVE'
                  ? 'border-teal-500/40 bg-teal-500/10 text-teal-300'
                  : 'border-navy-500 bg-navy-700 text-ink-3',
              )}
            >
              <CreditCard className="h-3 w-3" />
              {maskedPan(c.last4)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function ChatPanel() {
  const {
    scenarioId,
    messages,
    suggestions,
    busy,
    error,
    scenarioComplete,
    sendInput,
    resolvedComponents,
    resolveComponent,
  } = useDemoStore();
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, busy]);

  const send = (input: UserTurnInput) => void sendInput(input);

  const submitDraft = () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    send({ type: 'text', text });
  };

  return (
    <div className="flex h-full min-h-0 flex-col rounded-va-lg border border-navy-600 bg-navy-900">
      <MemberHeader />

      <div
        ref={scrollRef}
        className="scrollbar-thin min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4"
        data-testid="chat-scroll"
      >
        {messages.map((m) =>
          m.role === 'member' ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] rounded-va-lg rounded-br-va-sm bg-teal-700 px-3.5 py-2 text-sm leading-relaxed text-ink shadow-card">
                {m.text}
              </p>
            </div>
          ) : (
            <div key={m.id} className="flex gap-2.5">
              <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-700 font-mono text-[9px] font-bold text-teal-400">
                VA
              </span>
              <div className="min-w-0 max-w-[88%] flex-1 space-y-2.5">
                {(m.components ?? []).map((c) => (
                  <A2UIRenderer
                    key={c.id}
                    component={c}
                    onSend={send}
                    resolved={resolvedComponents[c.id]}
                    onResolve={(outcome) => resolveComponent(c.id, outcome)}
                  />
                ))}
              </div>
            </div>
          ),
        )}

        {busy ? (
          <div className="flex items-center gap-2 pl-9 text-ink-3">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-400" />
            <span className="font-mono text-[11px]">
              {PRODUCT_NAME} is working — watch the trace →
            </span>
          </div>
        ) : null}

        {error ? (
          <p className="rounded-va-md border border-danger-500/50 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
            {error}
          </p>
        ) : null}

        {scenarioComplete && scenarioId ? (
          <div className="flex items-center gap-2 rounded-va-md border border-teal-500/40 bg-teal-500/5 px-3 py-2.5">
            <CheckCheck className="h-4 w-4 shrink-0 text-teal-400" />
            <p className="text-sm text-teal-300">
              {scenarioById(scenarioId).title} — scenario complete.{' '}
              <span className="text-ink-2">
                {scenarioById(scenarioId).before} → {scenarioById(scenarioId).after}.
              </span>
            </p>
          </div>
        ) : null}
      </div>

      {suggestions.length > 0 ? (
        <div className="flex flex-wrap gap-2 border-t border-navy-700 px-4 py-2.5">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              data-testid="suggestion-chip"
              disabled={busy}
              onClick={() => send({ type: 'chip', text: s })}
              className="rounded-full border border-teal-500/50 bg-teal-500/10 px-3 py-1.5 text-sm text-teal-300 transition-colors hover:bg-teal-500/20 disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitDraft();
        }}
        className="flex items-center gap-2 border-t border-navy-600 bg-navy-850 px-3 py-2.5"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Or type your own message…"
          aria-label="Message Virtual Assistant"
          className="min-w-0 flex-1 rounded-va-md border border-navy-600 bg-navy-900 px-3 py-2 text-sm text-ink placeholder:text-ink-4 focus:border-teal-500/60 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || draft.trim().length === 0}
          aria-label="Send message"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-va-md bg-teal-600 text-navy-950 transition-colors hover:bg-teal-500 disabled:opacity-40"
        >
          <SendHorizonal className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
