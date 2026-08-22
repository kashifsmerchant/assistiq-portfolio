import { BatteryFull, Mic, Plus, SendHorizonal, Signal, Wifi } from 'lucide-react';

/**
 * CSS device bezel for the hidden /mockups/* capture routes (Plan A11).
 * Content area is exactly 390×844; the screenshot script targets the
 * element with id="capture" on each mockup page.
 */
export function PhoneFrame({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div
      id={id}
      className="w-max rounded-[58px] border border-navy-500 bg-navy-950 p-[12px] shadow-overlay"
    >
      <div className="relative flex h-[844px] w-[390px] flex-col overflow-hidden rounded-[46px] border border-navy-600 bg-navy-900">
        {/* Dynamic-island style notch */}
        <div
          aria-hidden
          className="absolute left-1/2 top-[10px] z-20 h-[28px] w-[112px] -translate-x-1/2 rounded-full bg-navy-950"
        />
        {children}
      </div>
    </div>
  );
}

export function PhoneStatusBar() {
  return (
    <div className="flex items-center justify-between px-7 pb-1 pt-4">
      <span className="font-heading text-sm font-semibold text-ink">9:41</span>
      <span className="flex items-center gap-1.5 text-ink-2">
        <Signal className="h-3.5 w-3.5" />
        <Wifi className="h-3.5 w-3.5" />
        <BatteryFull className="h-4 w-4" />
      </span>
    </div>
  );
}

export function PhoneChatHeader() {
  return (
    <div className="flex items-center gap-2.5 border-b border-navy-600 px-4 pb-3 pt-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-va-md bg-teal-600 font-heading text-sm font-bold text-navy-950">
        VA
      </span>
      <div className="min-w-0">
        <p className="font-heading text-sm font-bold text-ink">
          Virtual <span className="text-teal-400">Assistant</span>
        </p>
        <p className="flex items-center gap-1 text-[11px] text-ink-3">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
          Personal Benefits Concierge
        </p>
      </div>
      <span className="relative ml-auto flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 font-heading text-[11px] font-bold text-ink">
        PA
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-navy-900 bg-teal-400" />
      </span>
    </div>
  );
}

/** Non-interactive input bar for static compositions. */
export function PhoneInputBar() {
  return (
    <div className="mt-auto flex items-center gap-2 border-t border-navy-600 bg-navy-850 px-3 py-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-navy-500 text-ink-3">
        <Plus className="h-4 w-4" />
      </span>
      <span className="flex h-9 min-w-0 flex-1 items-center rounded-full border border-navy-600 bg-navy-900 px-3.5 text-sm text-ink-4">
        Message Virtual Assistant…
      </span>
      <span className="flex h-8 w-8 items-center justify-center text-ink-3">
        <Mic className="h-4 w-4" />
      </span>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-navy-950">
        <SendHorizonal className="h-4 w-4" />
      </span>
    </div>
  );
}

export function PhoneAgentRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2 px-3.5">
      <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-700 font-mono text-[9px] font-bold text-teal-400">
        VA
      </span>
      <div className="min-w-0 flex-1 space-y-2.5">{children}</div>
    </div>
  );
}

export function PhoneMemberBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end px-3.5">
      <p className="max-w-[80%] rounded-va-lg rounded-br-va-sm bg-teal-700 px-3.5 py-2 text-sm leading-relaxed text-ink shadow-card">
        {children}
      </p>
    </div>
  );
}

export function PhoneChips({ chips }: { chips: string[] }) {
  return (
    <div className="flex flex-wrap gap-2 px-3.5">
      {chips.map((c) => (
        <span
          key={c}
          className="rounded-full border border-teal-500/50 bg-teal-500/10 px-3 py-1.5 text-sm text-teal-300"
        >
          {c}
        </span>
      ))}
    </div>
  );
}
