import { Receipt } from 'lucide-react';
import { StatVisual } from '../../../components/capture/stat-visual';

export const metadata = { title: 'Visual — stat: receipt filing' };

export default function StatReceiptVisual() {
  return (
    <StatVisual
      kicker="Real moment · receipt filing"
      title="Ask only what's missing"
      before="14 fields"
      after="2 taps"
      detail="Snap a photo; the agent extracts twelve of fourteen fields from context and the receipt — the member confirms just the amount and the date."
      icon={<Receipt className="h-7 w-7" />}
    />
  );
}
