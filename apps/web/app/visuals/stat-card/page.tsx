import { CreditCard } from 'lucide-react';
import { StatVisual } from '../../../components/capture/stat-visual';

export const metadata = { title: 'Visual — stat: lost card' };

export default function StatCardVisual() {
  return (
    <StatVisual
      kicker="Real moment · lost card"
      title="Report, replace, keep paying"
      before="7 days"
      after="5 min"
      detail="Freeze and replace with one explicit confirmation, then provision to Apple Pay — the member pays at the pharmacy the same afternoon."
      icon={<CreditCard className="h-7 w-7" />}
    />
  );
}
