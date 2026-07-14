import { ShieldQuestion } from 'lucide-react';
import { StatVisual } from '../../../components/capture/stat-visual';

export const metadata = { title: 'Visual — stat: eligibility' };

export default function StatEligibilityVisual() {
  return (
    <StatVisual
      kicker="Real moment · eligibility"
      title="Grounded answers, cited sources"
      before="confusion"
      after="confidence"
      detail="An instant answer grounded in the official plan document with citations — plus a nudge: “here's $412 you haven't used.”"
      icon={<ShieldQuestion className="h-7 w-7" />}
    />
  );
}
