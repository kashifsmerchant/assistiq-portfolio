import type { LLMProvider, ProviderTurn, ProviderTurnContext } from '@virtual-assistant/contracts';
import { SCENARIO_SCRIPTS } from '../scripts';
import type { ScriptedStep } from '../scripts';

/**
 * ScriptedProvider — the default, deterministic provider. Turns come from the
 * scenario scripts in step order; the chat surfaces the next scripted
 * utterance as a tappable suggestion (PLAN A8). All governance outcomes still
 * come from the real pipeline — the script only plans calls and writes copy.
 */
export class ScriptedProvider implements LLMProvider {
  readonly kind = 'scripted' as const;

  stepAt(scenarioId: ProviderTurnContext['scenarioId'], stepIndex: number): ScriptedStep | null {
    return SCENARIO_SCRIPTS[scenarioId].steps[stepIndex] ?? null;
  }

  async nextTurn(ctx: ProviderTurnContext): Promise<ProviderTurn> {
    const step = this.stepAt(ctx.scenarioId, ctx.stepIndex);
    if (!step) {
      return {
        sense: { intent: 'scenario.complete', sentiment: 'positive', confidence: 1 },
        plan: { steps: ['Scenario script exhausted — close warmly'] },
        toolCalls: [],
        components: [
          {
            id: `end-${ctx.scenarioId}-${ctx.stepIndex}`,
            kind: 'text',
            markdown: "That's everything for this one — pick another scenario any time, or explore the trace we just built.",
          },
        ],
        reflect: { memoryWrites: [], learnings: [] },
        suggestions: [],
        scenarioComplete: true,
      };
    }
    return {
      sense: step.sense,
      plan: { steps: step.plan },
      toolCalls: structuredClone(step.toolCalls),
      components: structuredClone(step.components),
      reflect: structuredClone(step.reflect),
      suggestions: [...step.suggestions],
      scenarioComplete: step.scenarioComplete,
    };
  }
}
