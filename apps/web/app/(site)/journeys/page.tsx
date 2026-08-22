import { STATS } from '@virtual-assistant/contracts';
import {
  AfterPanel,
  BeforePanel,
  REAL_MOMENTS,
  RealMomentCard,
} from '../../../components/journeys/journey-content';

export const metadata = { title: 'Virtual Assistant — Member journeys' };

export default function JourneysPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-teal-400">
          S1 · Life event — divorce
        </p>
        <h1 className="mt-1 font-heading text-3xl font-bold text-ink">
          The same member, two journeys
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
          An employee just got divorced and has 30 days from the qualifying event to remove an
          ex-spouse from the plan, adjust an LFSA election mid-year, update an HSA beneficiary
          designation, and determine dependent-care FSA changes. {STATS.deadline}; {STATS.selfServePct}%
          of members could self-serve if the UX let them; ${STATS.avgForfeitureUsd} is the average
          FSA forfeiture when they stay confused.
        </p>
      </header>

      <section className="mt-8 grid gap-5 xl:grid-cols-2">
        <BeforePanel />
        <AfterPanel />
      </section>

      <section className="mt-12 pb-4">
        <h2 className="font-heading text-2xl font-bold text-ink">Real moments</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-2">
          The pattern generalizes — four everyday moments where minutes replace days because the
          agent starts in context, asks only what&rsquo;s missing, and acts across systems.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {REAL_MOMENTS.map((m) => (
            <RealMomentCard key={m.slug} moment={m} />
          ))}
        </div>
      </section>
    </main>
  );
}
