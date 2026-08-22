import { SUPPORT_LINE } from '@virtual-assistant/contracts';
import { AgentMarkdown, EscalationCTA, GuardrailNotice } from '../../../components/a2ui/cards';
import {
  PhoneAgentRow,
  PhoneChatHeader,
  PhoneFrame,
  PhoneInputBar,
  PhoneMemberBubble,
  PhoneStatusBar,
} from '../../../components/capture/phone-frame';

export const metadata = { title: 'Mockup — escalation CTA' };

/** S6 second beat: grounding failure → honest escalation with full context. */
export default function EscalationMockup() {
  return (
    <PhoneFrame id="capture">
      <PhoneStatusBar />
      <PhoneChatHeader />
      <div className="flex-1 space-y-4 overflow-hidden py-4">
        <PhoneMemberBubble>
          Does the plan cover out-of-country experimental treatments?
        </PhoneMemberBubble>
        <PhoneAgentRow>
          <GuardrailNotice
            card={{
              id: 'mock-grounding-fail',
              kind: 'guardrail-notice',
              message:
                'I could not verify an answer against your official plan documents (grounding 0.72 — below the 0.95 threshold), so I won’t guess about your coverage.',
              guardrailId: 'GR-CARD-018',
              layer: 'L5',
              severity: 'block',
            }}
          />
          <AgentMarkdown markdown="This one deserves a human expert — and you won't have to repeat yourself. I've packaged everything for them." />
          <EscalationCTA
            card={{
              id: 'mock-escalation',
              kind: 'escalation',
              reason:
                'Your question needs plan-specialist review; the answer is not in the Summary Plan Description with enough confidence to act on.',
              phone: SUPPORT_LINE,
              ctaLabel: 'Call a benefits specialist',
              contextSummary:
                'Member asked about out-of-country experimental treatment coverage. SPD retrieval scored 0.72 (< 0.95). Conversation transcript and plan context attached to the case.',
            }}
          />
        </PhoneAgentRow>
      </div>
      <PhoneInputBar />
    </PhoneFrame>
  );
}
