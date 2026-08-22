import {
  JourneyStrip,
  VisualFooter,
  VisualHeader,
  VisualRoot,
} from '../../../components/capture/visual-scaffold';

export const metadata = { title: 'Visual — journey S4 (claim denied)' };

/** S4 before/after: denied claim CLM-2214, days → 90 seconds. */
export default function JourneyS4Visual() {
  return (
    <VisualRoot width={2400} height={1200}>
      <VisualHeader kicker="S4 · Claim denied → appeal" title="Days → 90 seconds" />
      <div className="flex min-h-0 flex-1 flex-col gap-8">
        <JourneyStrip
          tone="deny"
          heading="Today: decoding the EOB"
          duration="Days"
          steps={[
            { label: 'Day 0', text: 'EOB arrives: “DENIED — EOB-197.” No explanation a human can use.' },
            { label: 'Day 1', text: 'Calls the carrier; transferred twice; told to “resubmit with documentation.”' },
            { label: 'Day 2', text: 'Hunts the provider portal for the right kind of receipt.' },
            { label: 'Day 4', text: 'Mails the appeal form and hopes it was the right one.' },
            { label: 'Day ?', text: 'Waits. No status, no confidence, $385 in limbo.' },
          ]}
        />
        <JourneyStrip
          tone="allow"
          heading="With Virtual Assistant: reason → fix → filed"
          duration="90 sec"
          steps={[
            { label: '0–30 s', text: '“Why was my claim denied?” — CLM-2214 pulled, EOB-197 translated: the receipt shows a total only.' },
            { label: '30–60 s', text: 'Exactly what the plan needs, listed: procedure-level charges, provider tax ID, date of service.' },
            { label: '60–80 s', text: 'Itemized receipt requested from Lakeview Imaging with one tap.' },
            { label: '80–90 s', text: 'Appeal submitted with a reference number — status tracked in the same thread.' },
          ]}
        />
      </div>
      <VisualFooter note="Clarity pillar in action: the denial reason in plain language first, then the fix — explain, request, submit, confirm." />
    </VisualRoot>
  );
}
