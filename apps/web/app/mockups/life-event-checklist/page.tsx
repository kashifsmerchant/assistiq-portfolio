import { AgentMarkdown, LifeEventChecklist } from '../../../components/a2ui/cards';
import {
  PhoneAgentRow,
  PhoneChatHeader,
  PhoneChips,
  PhoneFrame,
  PhoneInputBar,
  PhoneMemberBubble,
  PhoneStatusBar,
} from '../../../components/capture/phone-frame';

export const metadata = { title: 'Mockup — life-event checklist' };

/** S1: the four-task divorce checklist with live deadline pill. */
export default function LifeEventChecklistMockup() {
  return (
    <PhoneFrame id="capture">
      <PhoneStatusBar />
      <PhoneChatHeader />
      <div className="flex-1 space-y-4 overflow-hidden py-4">
        <PhoneMemberBubble>Show me the checklist</PhoneMemberBubble>
        <PhoneAgentRow>
          <AgentMarkdown markdown="Here's everything the plan requires after a divorce — I've already handled what I could from your record." />
          <LifeEventChecklist
            card={{
              id: 'mock-checklist',
              kind: 'life-event-checklist',
              title: 'Your 30-day benefits plan',
              eventLabel: 'Qualifying life event · Divorce',
              deadline: { daysRemaining: 28, deadlineDate: 'Aug 11, 2026' },
              items: [
                {
                  id: 'dep',
                  label: 'Remove ex-spouse from the medical plan',
                  status: 'done',
                  detail: 'Effective the last day of this month; COBRA notice sent automatically.',
                },
                {
                  id: 'lfsa',
                  label: 'Adjust LFSA election mid-year',
                  status: 'in-progress',
                  detail: 'Consistent-change rules allow a decrease — form pre-filled for review.',
                },
                {
                  id: 'hsa',
                  label: 'Update HSA beneficiary designation',
                  status: 'todo',
                  detail: 'Divorce does not change this automatically — currently D. Alvarez.',
                },
                {
                  id: 'dcfsa',
                  label: 'Determine dependent-care FSA changes',
                  status: 'todo',
                  detail: 'New filing status may change your IRS household limit.',
                },
              ],
            }}
          />
        </PhoneAgentRow>
        <PhoneChips chips={['Fix the HSA beneficiary', 'Review the LFSA form']} />
      </div>
      <PhoneInputBar />
    </PhoneFrame>
  );
}
