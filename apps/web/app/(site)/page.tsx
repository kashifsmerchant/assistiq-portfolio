'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  FileText,
  GaugeCircle,
  Map,
  Network,
  Presentation,
  ScanSearch,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { NORTH_STAR, PILLARS, STATS, TAGLINE } from '@virtual-assistant/contracts';
import { ARTIFACTS } from '../../lib/manifests';

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.45, ease: 'easeOut' },
} as const;

const ROUTES = [
  {
    href: '/demo',
    icon: <ScanSearch className="h-5 w-5" />,
    title: 'Live demo + Governance X-Ray',
    blurb: 'Six scripted scenarios; every policy decision visible beside the chat.',
    primary: true,
  },
  {
    href: '/governance',
    icon: <ShieldCheck className="h-5 w-5" />,
    title: 'Governance console',
    blurb: 'Audit log, 26 guardrails, policy-as-code, the kill switch.',
    primary: false,
  },
  {
    href: '/evals',
    icon: <GaugeCircle className="h-5 w-5" />,
    title: 'Eval dashboard',
    blurb: 'Release gates, the AT-01…14 matrix, experiment runs.',
    primary: false,
  },
  {
    href: '/journeys',
    icon: <Map className="h-5 w-5" />,
    title: 'Member journeys',
    blurb: 'The 8-week failure timeline vs. the Virtual Assistant flow.',
    primary: false,
  },
  {
    href: '/architecture',
    icon: <Network className="h-5 w-5" />,
    title: 'Architecture',
    blurb: 'Eight diagrams: platform, layers, policies, rollout.',
    primary: false,
  },
] as const;

export default function Home() {
  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.12),transparent_55%)]"
        />
        <div className="mx-auto max-w-6xl px-6 pb-16 pt-20 text-center sm:pb-20 sm:pt-28">
          <motion.p
            {...fadeUp}
            className="font-mono text-xs uppercase tracking-[0.35em] text-teal-400"
          >
            Virtual Assistant · Personal Benefits Concierge · built on Agentic Platform
          </motion.p>
          <motion.h1
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.08 }}
            className="mx-auto mt-5 max-w-3xl font-heading text-5xl font-bold leading-[1.05] text-ink sm:text-6xl"
          >
            Make support <span className="text-teal-400">invisible.</span>
          </motion.h1>
          <motion.p
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.16 }}
            className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink-2"
          >
            {NORTH_STAR}
          </motion.p>
          <motion.p
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.22 }}
            className="mx-auto mt-4 max-w-2xl text-sm italic text-ink-3"
          >
            {TAGLINE}
          </motion.p>
          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.3 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 rounded-va-md bg-teal-600 px-5 py-2.5 font-heading text-base font-bold text-navy-950 shadow-glow-teal transition-colors hover:bg-teal-500"
            >
              Open the demo <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/governance"
              className="inline-flex items-center gap-2 rounded-va-md border border-navy-500 bg-navy-800 px-5 py-2.5 font-heading text-base font-semibold text-ink transition-colors hover:border-teal-500/50"
            >
              Governance console
            </Link>
          </motion.div>
          <motion.p
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.36 }}
            className="mt-6 font-mono text-[11px] uppercase tracking-[0.25em] text-ink-4"
          >
            Trust is the product — the governance is the demo
          </motion.p>
        </div>
      </section>

      {/* Stat band */}
      <section className="border-y border-navy-600 bg-navy-950">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 sm:grid-cols-3">
          <motion.div {...fadeUp} className="text-center">
            <p className="font-heading text-5xl font-bold text-amber-400">60-day</p>
            <p className="mt-2 text-sm text-ink-2">deadlines easily missed</p>
          </motion.div>
          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="text-center">
            <p className="font-heading text-5xl font-bold text-teal-400">{STATS.selfServePct}%</p>
            <p className="mt-2 text-sm text-ink-2">of members could self-serve — if the UX let them</p>
          </motion.div>
          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.16 }} className="text-center">
            <p className="font-heading text-5xl font-bold text-amber-400">
              ${STATS.avgForfeitureUsd}
            </p>
            <p className="mt-2 text-sm text-ink-2">average FSA forfeiture when confused</p>
          </motion.div>
        </div>
      </section>

      {/* Pillars */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <motion.div {...fadeUp} className="grid gap-4 sm:grid-cols-3">
          {PILLARS.map((p) => (
            <div
              key={p.name}
              className="rounded-va-lg border border-navy-600 bg-navy-800 px-5 py-5 shadow-card"
            >
              <h2 className="font-heading text-lg font-bold text-teal-400">{p.name}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{p.description}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Explore */}
      <section className="mx-auto max-w-6xl px-6 pb-16">
        <motion.h2 {...fadeUp} className="font-heading text-2xl font-bold text-ink">
          Explore the case study
        </motion.h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ROUTES.map((r, i) => (
            <motion.div key={r.href} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.05 }}>
              <Link
                href={r.href}
                className={`group flex h-full flex-col rounded-va-lg border p-5 shadow-card transition-colors ${
                  r.primary
                    ? 'border-teal-500/50 bg-navy-800 hover:border-teal-400'
                    : 'border-navy-600 bg-navy-800 hover:border-teal-500/50'
                }`}
              >
                <span className={r.primary ? 'text-teal-400' : 'text-ink-2'}>{r.icon}</span>
                <h3 className="mt-3 flex items-center gap-1.5 text-base font-semibold text-ink">
                  {r.title}
                  <ArrowRight className="h-4 w-4 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-400" />
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{r.blurb}</p>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Artifacts */}
      <section className="border-t border-navy-600 bg-navy-950">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <motion.div {...fadeUp}>
            <h2 className="flex items-center gap-2 font-heading text-2xl font-bold text-ink">
              <Sparkles className="h-5 w-5 text-amber-400" />
              Artifacts
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-2">
              The full document set behind the prototype — specs, risk assessment, eval plan, and
              the portfolio review deck.
            </p>
          </motion.div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ARTIFACTS.map((a, i) => (
              <motion.a
                key={a.file}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: i * 0.04 }}
                href={`/artifacts/${a.file}`}
                className="group flex items-start gap-3 rounded-va-md border border-navy-600 bg-navy-800 px-4 py-3.5 transition-colors hover:border-amber-500/50"
              >
                {a.kind === 'PPTX' ? (
                  <Presentation className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                ) : (
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                )}
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink group-hover:text-amber-300">
                    {a.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-3">
                    {a.description}
                  </span>
                  <span className="mt-1.5 block font-mono text-[10px] text-ink-4">
                    {a.file} · {a.kind}
                  </span>
                </span>
              </motion.a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
