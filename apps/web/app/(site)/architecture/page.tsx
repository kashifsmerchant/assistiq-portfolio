'use client';

import { useState } from 'react';
import { ImageOff, Lightbulb } from 'lucide-react';
import { DIAGRAMS, type DiagramEntry } from '../../../lib/manifests';

/**
 * Diagram SVGs are rendered from docs/diagrams (Mermaid, token-themed) and
 * served from public/diagrams. A styled fallback renders if a file fails to
 * load; re-render with `pnpm build:artifacts`.
 */
function DiagramFigure({ diagram }: { diagram: DiagramEntry }) {
  const [missing, setMissing] = useState(false);
  const src = `/diagrams/${diagram.name}.dark.svg`;

  return (
    <figure
      id={diagram.name}
      className="overflow-hidden rounded-va-lg border border-navy-600 bg-navy-800 shadow-card"
    >
      <div className="border-b border-navy-600 bg-navy-850 px-5 py-3.5">
        <h2 className="font-heading text-lg font-bold text-ink">{diagram.title}</h2>
        <figcaption className="mt-1 text-sm leading-relaxed text-ink-2">
          {diagram.caption}
        </figcaption>
      </div>

      <div className="bg-navy-900 p-4">
        {missing ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-va-md border border-dashed border-navy-500 px-6 py-14 text-center">
            <ImageOff className="h-6 w-6 text-navy-400" />
            <p className="text-sm text-ink-3">
              <span className="font-mono text-xs">{diagram.name}.dark.svg</span> failed to load —
              re-render the diagram set with{' '}
              <span className="font-mono text-xs">pnpm build:artifacts</span>.
            </p>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- local SVGs; next/image adds nothing for vector files
          <img
            src={src}
            alt={diagram.title}
            className="mx-auto max-h-[560px] w-full max-w-full object-contain"
            onError={() => setMissing(true)}
          />
        )}
      </div>

      <ul className="space-y-1.5 border-t border-navy-600 px-5 py-3.5">
        {diagram.notes.map((n, i) => (
          <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-ink-3">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            {n}
          </li>
        ))}
      </ul>
    </figure>
  );
}

export default function ArchitecturePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-teal-400">
          Virtual Assistant on the Agentic Platform
        </p>
        <h1 className="mt-1 font-heading text-3xl font-bold text-ink">Architecture</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
          Eight diagrams tell the whole story: how a member utterance becomes a governed tool
          call, why every layer exists, and how the system earns the right to act. Terminology is
          canonical — the same names appear in the trace, the console, and the specs.
        </p>
      </header>

      <div className="mt-8 space-y-8 pb-4">
        {DIAGRAMS.map((d) => (
          <DiagramFigure key={d.name} diagram={d} />
        ))}
      </div>
    </main>
  );
}
