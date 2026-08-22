import { STATS } from '@virtual-assistant/contracts';
import { AfterPanel, BeforePanel } from '../../../components/journeys/journey-content';
import { VisualFooter, VisualHeader, VisualRoot } from '../../../components/capture/visual-scaffold';

export const metadata = { title: 'Visual — journey map' };

/** Wide 2400×1200 before/after journey map with annotated emotion curves. */
export default function JourneyMapVisual() {
  return (
    <VisualRoot width={2400} height={1200}>
      <VisualHeader
        kicker="S1 · Life event — divorce · 30-day window"
        title="The same member, two journeys"
        aside={
          <span className="flex items-center gap-6 rounded-va-md border border-navy-600 bg-navy-800 px-6 py-3">
            <span className="text-center">
              <span className="block font-heading text-2xl font-bold text-amber-400">60-day</span>
              <span className="block text-xs text-ink-3">deadlines missed</span>
            </span>
            <span className="text-center">
              <span className="block font-heading text-2xl font-bold text-teal-400">
                {STATS.selfServePct}%
              </span>
              <span className="block text-xs text-ink-3">could self-serve</span>
            </span>
            <span className="text-center">
              <span className="block font-heading text-2xl font-bold text-amber-400">
                ${STATS.avgForfeitureUsd}
              </span>
              <span className="block text-xs text-ink-3">avg. forfeiture</span>
            </span>
          </span>
        }
      />
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-10">
        <BeforePanel compact />
        <AfterPanel compact />
      </div>
      <VisualFooter note="Emotion over time: the portal-era journey ends in panic at week 8; the Virtual Assistant journey ends confirmed in minutes." />
    </VisualRoot>
  );
}
