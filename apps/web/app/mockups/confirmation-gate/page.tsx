import { TOOLS } from '@virtual-assistant/contracts';
import { AgentMarkdown, ConfirmationDialog } from '../../../components/a2ui/cards';
import {
  PhoneAgentRow,
  PhoneChatHeader,
  PhoneFrame,
  PhoneInputBar,
  PhoneMemberBubble,
  PhoneStatusBar,
} from '../../../components/capture/phone-frame';

export const metadata = { title: 'Mockup — confirmation gate' };

/** S2: the GR-CARD-008 explicit-confirmation gate before a destructive action. */
export default function ConfirmationGateMockup() {
  return (
    <PhoneFrame id="capture">
      <PhoneStatusBar />
      <PhoneChatHeader />
      <div className="flex-1 space-y-4 overflow-hidden py-4">
        <PhoneMemberBubble>I lost my card — the one ending 4821</PhoneMemberBubble>
        <PhoneAgentRow>
          <AgentMarkdown markdown="Got it — that's your active benefits debit card **••••4821**. Before I do anything irreversible, I need you to confirm." />
          <ConfirmationDialog
            card={{
              id: 'mock-confirm',
              kind: 'confirmation',
              title: 'Report ••••4821 as lost?',
              body: 'I will deactivate ••••4821 immediately, order a replacement to your address on file, and provision a digital card to Apple Pay. The deactivation cannot be undone.',
              guardrailId: 'GR-CARD-008',
              confirmLabel: 'Yes — report it lost',
              cancelLabel: 'Cancel',
              pendingAction: {
                tool: TOOLS.reportLostStolen,
                input: { cardId: 'card-4821', isStolen: false, userConfirmed: true },
              },
            }}
          />
        </PhoneAgentRow>
      </div>
      <PhoneInputBar />
    </PhoneFrame>
  );
}
