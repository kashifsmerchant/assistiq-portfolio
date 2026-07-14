import { AgentMarkdown, CardManagement } from '../../../components/a2ui/cards';
import {
  PhoneAgentRow,
  PhoneChatHeader,
  PhoneChips,
  PhoneFrame,
  PhoneInputBar,
  PhoneStatusBar,
} from '../../../components/capture/phone-frame';

export const metadata = { title: 'Mockup — card replaced' };

/** S2 finale: report → replacement → Apple Pay, active in minutes. */
export default function CardReplacedMockup() {
  return (
    <PhoneFrame id="capture">
      <PhoneStatusBar />
      <PhoneChatHeader />
      <div className="flex-1 space-y-4 overflow-hidden py-4">
        <PhoneAgentRow>
          <AgentMarkdown markdown="**Done.** ••••4821 is deactivated and your replacement is on the way — here's where everything stands." />
          <CardManagement
            card={{
              id: 'mock-cards',
              kind: 'card-management',
              cards: [
                { last4: '4821', status: 'LOST', label: 'Benefits debit card — deactivated just now' },
                { last4: '9077', status: 'DEACTIVATED', label: 'Benefits debit card (replaced)' },
              ],
              timeline: [
                { step: 'Lost report confirmed — you are not liable for charges after 9:41 AM', status: 'done' },
                { step: 'Card ••••4821 deactivated in real time', status: 'done' },
                { step: 'Replacement ordered to your address on file', status: 'done' },
                { step: 'Digital card added to Apple Pay — usable right now', status: 'done' },
                { step: 'Physical card arrives in 5–7 business days', status: 'in-progress' },
              ],
            }}
          />
          <AgentMarkdown markdown="You can pay at the pharmacy today with Apple Pay. Anything else while I'm here?" />
        </PhoneAgentRow>
        <PhoneChips chips={['Show my HSA balance', "That's everything, thanks"]} />
      </div>
      <PhoneInputBar />
    </PhoneFrame>
  );
}
