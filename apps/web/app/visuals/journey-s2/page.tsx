import {
  JourneyStrip,
  VisualFooter,
  VisualHeader,
  VisualRoot,
} from '../../../components/capture/visual-scaffold';

export const metadata = { title: 'Visual — journey S2 (lost card)' };

/** S2 before/after: lost card, 7 days → 5 minutes. */
export default function JourneyS2Visual() {
  return (
    <VisualRoot width={2400} height={1200}>
      <VisualHeader kicker="S2 · Lost card — happy path" title="7 days → 5 minutes" />
      <div className="flex min-h-0 flex-1 flex-col gap-8">
        <JourneyStrip
          tone="deny"
          heading="Today: the 800-number week"
          duration="7 days"
          steps={[
            { label: 'Day 0', text: 'Notices the card is gone at the pharmacy; pays out of pocket.' },
            { label: 'Day 0, later', text: 'Calls the support line — 40 minutes of hold and identity questions.' },
            { label: 'Day 1', text: 'Report finally filed; told the replacement takes 5–7 business days.' },
            { label: 'Day 3', text: 'Second pharmacy trip, still paying out of pocket, receipts piling up.' },
            { label: 'Day 7', text: 'Card arrives — one more call required to activate it.' },
          ]}
        />
        <JourneyStrip
          tone="allow"
          heading="With Virtual Assistant: report to Apple Pay"
          duration="5 min"
          steps={[
            { label: 'Min 0', text: '“I lost my card” — ownership verified, ••••4821 vs ••••9077 disambiguated.' },
            { label: 'Min 1', text: 'One explicit confirmation gate — nothing destructive without it.' },
            { label: 'Min 2', text: 'Card deactivated in real time; zero liability from the moment of report.' },
            { label: 'Min 3', text: 'Replacement ordered to the address on file — no forms.' },
            { label: 'Min 5', text: 'Digital card provisioned to Apple Pay — she pays at the pharmacy today.' },
          ]}
        />
      </div>
      <VisualFooter note="Every step on the right passed through the policy gateway — P-001, P-002, and the GR-CARD-008 confirmation gate, all visible in the trace." />
    </VisualRoot>
  );
}
