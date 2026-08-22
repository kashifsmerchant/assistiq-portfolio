import { FileQuestion } from 'lucide-react';
import { StatVisual } from '../../../components/capture/stat-visual';

export const metadata = { title: 'Visual — stat: claim denied' };

export default function StatClaimVisual() {
  return (
    <StatVisual
      kicker="Real moment · claim denied"
      title="From cryptic denial to filed appeal"
      before="days"
      after="90 sec"
      detail="Virtual Assistant explains the denial reason in plain language, requests the missing itemized receipt, and submits the appeal — in one conversation."
      icon={<FileQuestion className="h-7 w-7" />}
    />
  );
}
