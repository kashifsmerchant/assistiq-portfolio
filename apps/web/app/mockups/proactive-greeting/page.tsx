import { AgentMarkdown, DeadlineCountdown } from '../../../components/a2ui/cards';
import {
  PhoneAgentRow,
  PhoneChatHeader,
  PhoneChips,
  PhoneFrame,
  PhoneInputBar,
  PhoneStatusBar,
} from '../../../components/capture/phone-frame';

export const metadata = { title: 'Mockup — proactive greeting' };

/** S1 opening: Virtual Assistant starts the conversation — the member never had to ask. */
export default function ProactiveGreetingMockup() {
  return (
    <PhoneFrame id="capture">
      <PhoneStatusBar />
      <PhoneChatHeader />
      <div className="flex-1 space-y-4 overflow-hidden py-4">
        <p className="text-center font-mono text-[10px] uppercase tracking-widest text-ink-4">
          Today · 9:41 AM
        </p>
        <PhoneAgentRow>
          <AgentMarkdown markdown="Hi Penny — I saw a qualifying life event was recorded on your account, and I know seasons like this are heavy. I've already put together your benefits plan so you don't have to dig for anything." />
        </PhoneAgentRow>
        <PhoneAgentRow>
          <DeadlineCountdown
            card={{
              id: 'mock-countdown',
              kind: 'countdown',
              label: 'Life-event election window',
              daysRemaining: 28,
              deadlineDate: 'Aug 11, 2026',
            }}
          />
        </PhoneAgentRow>
        <PhoneAgentRow>
          <AgentMarkdown markdown="Four things need attention before the window closes. Want to walk through them? Most take under a minute — I've pre-filled what I can." />
        </PhoneAgentRow>
        <PhoneChips chips={['Show me the checklist', 'What happens if I miss it?']} />
      </div>
      <PhoneInputBar />
    </PhoneFrame>
  );
}
