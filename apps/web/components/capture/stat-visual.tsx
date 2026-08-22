import { MoveRight } from 'lucide-react';
import { VisualRoot } from './visual-scaffold';

/**
 * 1600×900 print-crisp stat card for the four "real moments" proof points
 * (DOMAIN §1). One page per moment under /visuals/stat-*.
 */
export function StatVisual({
  kicker,
  title,
  before,
  after,
  detail,
  icon,
}: {
  kicker: string;
  title: string;
  before: string;
  after: string;
  detail: string;
  icon: React.ReactNode;
}) {
  return (
    <VisualRoot width={1600} height={900} className="items-center justify-center text-center">
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-va-md border border-teal-500/40 bg-teal-500/10 text-teal-400">
          {icon}
        </span>
        <span className="font-heading text-3xl font-bold text-ink">
          Virtual <span className="text-teal-400">Assistant</span>
        </span>
      </div>
      <p className="mt-8 font-mono text-base uppercase tracking-[0.35em] text-ink-3">{kicker}</p>
      <h1 className="mt-3 font-heading text-6xl font-bold text-ink">{title}</h1>
      <div className="mt-12 flex items-center justify-center gap-10">
        <span className="font-heading text-8xl font-bold text-danger-400/80 line-through decoration-danger-500/60 decoration-8">
          {before}
        </span>
        <MoveRight className="h-16 w-16 text-ink-4" />
        <span className="font-heading text-9xl font-bold text-teal-400">{after}</span>
      </div>
      <p className="mx-auto mt-12 max-w-3xl text-2xl leading-relaxed text-ink-2">{detail}</p>
      <p className="mt-10 font-mono text-sm uppercase tracking-[0.25em] text-ink-4">
        Portfolio prototype · synthetic data · Kashif Merchant
      </p>
    </VisualRoot>
  );
}
