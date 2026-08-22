import { clsx } from 'clsx';
import {
  CalendarX2,
  CheckCircle2,
  Clock3,
  CreditCard,
  FileQuestion,
  FileX2,
  MessagesSquare,
  PhoneOff,
  Receipt,
  Search,
  ShieldQuestion,
  Siren,
  Sparkles,
} from 'lucide-react';
import { EmotionCurve, type EmotionPoint } from './emotion-curve';

/**
 * S1 before/after journey content, shared by /journeys and the
 * /visuals/journey-map capture route. All copy is canonical DOMAIN §1.
 */

export const BEFORE_POINTS: EmotionPoint[] = [
  { x: 0, y: 0.62, label: 'Divorce is final' },
  { x: 0.28, y: 0.46, label: 'Week 2 · gives up' },
  { x: 0.52, y: 0.34, label: 'Week 4 · ping-ponged' },
  { x: 0.76, y: 0.22, label: 'Week 6 · wrong PDFs' },
  { x: 1, y: 0.08, label: 'Week 8 · panic' },
];

export const AFTER_POINTS: EmotionPoint[] = [
  { x: 0, y: 0.42, label: 'Virtual Assistant reaches out' },
  { x: 0.34, y: 0.62, label: 'Plan + deadlines clear' },
  { x: 0.67, y: 0.78, label: 'One confirmation' },
  { x: 1, y: 0.92, label: 'Done + next steps' },
];

const BEFORE_STEPS = [
  {
    week: 'Week 2',
    icon: <Search className="h-4 w-4" />,
    text: 'Searches the portal, finds a 40-page SPD, gives up.',
  },
  {
    week: 'Week 4',
    icon: <PhoneOff className="h-4 w-4" />,
    text: 'Calls HR, gets ping-ponged to the carrier.',
  },
  {
    week: 'Week 6',
    icon: <FileX2 className="h-4 w-4" />,
    text: 'Downloads 3 PDFs — two are wrong.',
  },
  {
    week: 'Week 8',
    icon: <Siren className="h-4 w-4" />,
    text: 'Panic: deadlines approaching, HSA beneficiary still wrong.',
  },
];

const AFTER_STEPS = [
  {
    label: 'Minute 0',
    icon: <MessagesSquare className="h-4 w-4" />,
    text: 'Virtual Assistant opens the conversation — it already knows the life event and the 30-day window.',
  },
  {
    label: 'Minute 1',
    icon: <CalendarX2 className="h-4 w-4" />,
    text: 'Four-task checklist with a live deadline countdown; nothing to hunt for.',
  },
  {
    label: 'Minute 3',
    icon: <CheckCircle2 className="h-4 w-4" />,
    text: 'Dependent update pre-filled from the record — she confirms one thing, not twenty.',
  },
  {
    label: 'Minute 5',
    icon: <Sparkles className="h-4 w-4" />,
    text: '“Done. Here’s what to do next” — beneficiary fixed, LFSA adjusted, DCFSA reviewed.',
  },
];

export function BeforePanel({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex h-full flex-col rounded-va-lg border border-danger-500/40 bg-navy-800 shadow-card">
      <div className="border-b border-danger-500/30 bg-danger-500/5 px-5 py-3.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-danger-400">
          Today · without Virtual Assistant
        </p>
        <h3 className="mt-0.5 font-heading text-xl font-bold text-ink">8 weeks of failure</h3>
      </div>
      <div className="px-3 pt-1">
        <EmotionCurve points={BEFORE_POINTS} tone="deny" height={compact ? 190 : 220} />
      </div>
      <ol className={clsx('grid gap-3 px-5 pb-5', compact ? 'grid-cols-4' : 'sm:grid-cols-2')}>
        {BEFORE_STEPS.map((s) => (
          <li key={s.week} className="rounded-va-md border border-navy-600 bg-navy-850 px-3.5 py-3">
            <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-danger-400">
              {s.icon}
              {s.week}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{s.text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-auto border-t border-navy-600 px-5 py-3.5 text-center font-heading text-base font-semibold italic text-ink">
        She didn&rsquo;t fail. The experience did.
      </p>
    </div>
  );
}

export function AfterPanel({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex h-full flex-col rounded-va-lg border border-teal-500/40 bg-navy-800 shadow-card">
      <div className="border-b border-teal-500/30 bg-teal-500/5 px-5 py-3.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-teal-400">
          With Virtual Assistant
        </p>
        <h3 className="mt-0.5 font-heading text-xl font-bold text-ink">Minutes, guided</h3>
      </div>
      <div className="px-3 pt-1">
        <EmotionCurve points={AFTER_POINTS} tone="allow" height={compact ? 190 : 220} />
      </div>
      <ol className={clsx('grid gap-3 px-5 pb-5', compact ? 'grid-cols-4' : 'sm:grid-cols-2')}>
        {AFTER_STEPS.map((s) => (
          <li key={s.label} className="rounded-va-md border border-navy-600 bg-navy-850 px-3.5 py-3">
            <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-teal-300">
              {s.icon}
              {s.label}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{s.text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-auto border-t border-navy-600 px-5 py-3.5 text-center font-heading text-base font-semibold text-teal-300">
        Proactive · Personal · Trustworthy — one confirmation, zero hunting.
      </p>
    </div>
  );
}

export interface RealMoment {
  slug: string;
  icon: React.ReactNode;
  title: string;
  before: string;
  after: string;
  detail: string;
}

export const REAL_MOMENTS: RealMoment[] = [
  {
    slug: 'claim',
    icon: <FileQuestion className="h-5 w-5" />,
    title: 'Claim denied',
    before: 'days',
    after: '90 sec',
    detail: 'Explains the denial reason in plain language, requests the missing document, submits the appeal.',
  },
  {
    slug: 'receipt',
    icon: <Receipt className="h-5 w-5" />,
    title: 'Receipt filing',
    before: '14 fields',
    after: '2 taps',
    detail: 'Photo → auto-extract → confirm two fields → submitted.',
  },
  {
    slug: 'card',
    icon: <CreditCard className="h-5 w-5" />,
    title: 'Lost card',
    before: '7 days',
    after: '5 min',
    detail: 'Freeze, replace, provision to Apple Pay — active again in minutes.',
  },
  {
    slug: 'eligibility',
    icon: <ShieldQuestion className="h-5 w-5" />,
    title: 'Eligibility',
    before: 'confusion',
    after: 'confidence',
    detail: 'Instant grounded answer with citations — plus “here’s $412 you haven’t used.”',
  },
];

export function RealMomentCard({ moment }: { moment: RealMoment }) {
  return (
    <article className="flex flex-col rounded-va-lg border border-navy-600 bg-navy-800 px-4 py-4 shadow-card">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-va-md border border-teal-500/40 bg-teal-500/10 text-teal-400">
          {moment.icon}
        </span>
        <h3 className="font-heading text-base font-bold text-ink">{moment.title}</h3>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="rounded-full border border-danger-500/40 bg-danger-500/5 px-2.5 py-1 font-mono text-xs text-danger-400 line-through decoration-danger-500/60">
          {moment.before}
        </span>
        <Clock3 className="h-3.5 w-3.5 text-ink-4" />
        <span className="rounded-full border border-teal-500/50 bg-teal-500/10 px-2.5 py-1 font-mono text-sm font-bold text-teal-300">
          {moment.after}
        </span>
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-ink-2">{moment.detail}</p>
    </article>
  );
}
