import { clsx } from 'clsx';

/**
 * Fixed-size, print-crisp scaffolding for the hidden /visuals/* capture
 * routes (Plan A11). The screenshot script clips to id="capture"; sizes are
 * exact pixels so captures are reproducible at 3×.
 */
export function VisualRoot({
  width,
  height,
  children,
  className,
}: {
  width: number;
  height: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      id="capture"
      style={{ width, height }}
      className={clsx(
        'flex flex-col overflow-hidden border border-navy-600 bg-navy-950 p-14',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function VisualHeader({
  kicker,
  title,
  aside,
}: {
  kicker: string;
  title: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-6 pb-8">
      <div>
        <p className="font-mono text-sm uppercase tracking-[0.35em] text-teal-400">{kicker}</p>
        <h1 className="mt-2 font-heading text-5xl font-bold leading-tight text-ink">{title}</h1>
      </div>
      <div className="flex items-center gap-4">
        {aside}
        <span className="font-heading text-2xl font-bold text-ink">
          Virtual <span className="text-teal-400">Assistant</span>
        </span>
      </div>
    </div>
  );
}

export function VisualFooter({ note }: { note: string }) {
  return (
    <div className="mt-auto flex items-center justify-between border-t border-navy-600 pt-5">
      <p className="text-base text-ink-3">{note}</p>
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-ink-4">
        Portfolio prototype · synthetic data · Kashif Merchant
      </p>
    </div>
  );
}

export interface JourneyStripStep {
  label: string;
  text: string;
}

/** One before/after strip: a labeled row of steps in deny or allow tone. */
export function JourneyStrip({
  tone,
  heading,
  duration,
  steps,
}: {
  tone: 'deny' | 'allow';
  heading: string;
  duration: string;
  steps: JourneyStripStep[];
}) {
  const border = tone === 'deny' ? 'border-danger-500/40' : 'border-teal-500/40';
  const headBg = tone === 'deny' ? 'bg-danger-500/5' : 'bg-teal-500/5';
  const accent = tone === 'deny' ? 'text-danger-400' : 'text-teal-300';
  return (
    <div className={clsx('flex-1 overflow-hidden rounded-va-lg border bg-navy-800 shadow-card', border)}>
      <div className={clsx('flex items-baseline justify-between border-b px-8 py-5', border, headBg)}>
        <h2 className="font-heading text-3xl font-bold text-ink">{heading}</h2>
        <p className={clsx('font-heading text-4xl font-bold', accent)}>{duration}</p>
      </div>
      <div className="grid h-[calc(100%-84px)] auto-cols-fr grid-flow-col gap-6 px-8 py-7">
        {steps.map((s, i) => (
          <div key={i} className="flex flex-col rounded-va-md border border-navy-600 bg-navy-850 px-5 py-4">
            <p className={clsx('font-mono text-sm font-bold', accent)}>{s.label}</p>
            <p className="mt-2 text-lg leading-relaxed text-ink-2">{s.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
