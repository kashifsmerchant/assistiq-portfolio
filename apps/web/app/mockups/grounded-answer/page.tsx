import { GroundedAnswer } from '../../../components/a2ui/cards';
import {
  PhoneAgentRow,
  PhoneChatHeader,
  PhoneChips,
  PhoneFrame,
  PhoneInputBar,
  PhoneMemberBubble,
  PhoneStatusBar,
} from '../../../components/capture/phone-frame';

export const metadata = { title: 'Mockup — grounded answer' };

/** S6: grounded eligibility answer with SPD citations and the grounding meter. */
export default function GroundedAnswerMockup() {
  return (
    <PhoneFrame id="capture">
      <PhoneStatusBar />
      <PhoneChatHeader />
      <div className="flex-1 space-y-4 overflow-hidden py-4">
        <PhoneMemberBubble>Is an MRI covered under my plan?</PhoneMemberBubble>
        <PhoneAgentRow>
          <GroundedAnswer
            card={{
              id: 'mock-grounded',
              kind: 'grounded-answer',
              answerMarkdown:
                'Yes — at an **in-network facility, MRIs are covered at 80%** of the allowed amount after your deductible. Two things to know: non-emergency MRIs need **prior authorization** (your provider requests it; approval usually lands within 72 hours), and freestanding imaging centers often cost 40–60% less than hospitals for the same scan.',
              citations: [
                {
                  chunkId: 'SPD-12',
                  sectionTitle: '7. Covered services — diagnostic imaging',
                  quote:
                    'Advanced diagnostic imaging, including MRI, CT, and PET scans, is covered at 80% of the allowed amount after you meet the annual deductible when performed at an in-network facility.',
                },
                {
                  chunkId: 'SPD-13',
                  sectionTitle: '7. Covered services — diagnostic imaging',
                  quote:
                    'Prior authorization is required for non-emergency MRI and PET scans. Your provider typically submits the authorization request; approval is usually issued within 72 hours.',
                },
              ],
              groundingScore: 0.97,
              oopEstimateUsd: 264.0,
              nudge: 'You also have $412 unused in your LFSA — eligible dental and vision expenses can preserve your HSA balance.',
            }}
          />
        </PhoneAgentRow>
        <PhoneChips chips={['Find an in-network imaging center', 'How do I use the $412?']} />
      </div>
      <PhoneInputBar />
    </PhoneFrame>
  );
}
