import { NORTH_STAR, PILLARS, PRODUCT_NAME, TAGLINE } from '@assistiq/contracts';

/**
 * Phase-0 placeholder home. Agent B replaces this with the full landing page
 * (hero, stat band, links to /demo /governance /evals /journeys /architecture,
 * downloadable artifacts) per D1.
 */
export default function Home() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-4xl flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <p className="font-mono text-sm uppercase tracking-[0.3em] text-teal-400">
        {PRODUCT_NAME} · Personal Benefits Concierge
      </p>
      <h1 className="text-5xl font-semibold leading-tight">Make support invisible.</h1>
      <p className="max-w-2xl text-lg text-ink-2">{NORTH_STAR}</p>
      <p className="max-w-2xl text-sm italic text-ink-3">{TAGLINE}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {PILLARS.map((p) => (
          <div key={p.name} className="rounded-aiq-md border border-navy-600 bg-navy-800 px-5 py-4 text-left shadow-card">
            <h2 className="text-base font-semibold text-teal-400">{p.name}</h2>
            <p className="mt-1 text-sm text-ink-2">{p.description}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
