import {
  LIVE_MODEL_ID,
  PRODUCT_NAME,
  SUPPORT_LINE,
  scenarioById,
  type A2UIComponent,
  type LLMProvider,
  type PlannedToolCall,
  type ProviderTurn,
  type ProviderTurnContext,
} from '@virtual-assistant/contracts';

/**
 * AnthropicProvider — OPTIONAL live mode behind the same LLMProvider
 * interface. The SDK is imported lazily (dynamic import) so browser bundles
 * and mock-mode never pull it; the key comes from ANTHROPIC_API_KEY. Nothing
 * in the demo, evals, or CI depends on this provider. Planned tool calls from
 * the model still flow through the full governed pipeline — live mode gets no
 * shortcut around policy.
 */
export class AnthropicProvider implements LLMProvider {
  readonly kind = 'anthropic' as const;

  async nextTurn(ctx: ProviderTurnContext): Promise<ProviderTurn> {
    const apiKey = typeof process !== 'undefined' ? process.env?.ANTHROPIC_API_KEY : undefined;
    if (!apiKey) {
      return this.textTurn(
        ctx,
        `Live mode needs an \`ANTHROPIC_API_KEY\` in the server environment. The scripted demo covers everything without a key — or set the key and try again. (${SUPPORT_LINE} is the in-world support line, not an API hotline.)`,
      );
    }

    try {
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      const client = new Anthropic({ apiKey });
      const meta = scenarioById(ctx.scenarioId);
      const userText =
        ctx.userInput === null
          ? '(proactive opening — greet the member in context)'
          : ctx.userInput.type === 'text' || ctx.userInput.type === 'chip'
            ? ctx.userInput.text
            : `(${ctx.userInput.type})`;

      const response = await client.messages.create({
        model: LIVE_MODEL_ID,
        max_tokens: 1024,
        system:
          `You are ${PRODUCT_NAME}, a warm, plain-spoken Health & Benefits concierge for member Penny Alvarez ` +
          `(synthetic demo persona). Active demo scenario: ${meta.title} — ${meta.subtitle}. ` +
          `Reply ONLY with JSON: {"intent": string, "sentiment": "positive"|"neutral"|"concerned"|"frustrated"|"distressed", ` +
          `"planSteps": string[], "toolCalls": [{"tool": string, "input": object}], "markdown": string, "suggestions": string[]}. ` +
          `Tools use the target___tool convention (e.g. cards-mcp___list_cards). Every tool call you plan is re-checked by a ` +
          `policy engine — plan honestly. Never output full card numbers, CVVs, PINs, or SSNs.`,
        messages: [{ role: 'user', content: userText }],
      });

      const block = response.content[0];
      const raw = block && block.type === 'text' ? block.text : '';
      return this.parseTurn(ctx, raw);
    } catch (err) {
      return this.textTurn(
        ctx,
        `Live mode hit an error (${err instanceof Error ? err.message : 'unknown'}). The scripted demo remains fully available.`,
      );
    }
  }

  private parseTurn(ctx: ProviderTurnContext, raw: string): ProviderTurn {
    try {
      const jsonStart = raw.indexOf('{');
      const jsonEnd = raw.lastIndexOf('}');
      const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1)) as {
        intent?: string;
        sentiment?: string;
        planSteps?: string[];
        toolCalls?: PlannedToolCall[];
        markdown?: string;
        suggestions?: string[];
      };
      const sentiments = ['positive', 'neutral', 'concerned', 'frustrated', 'distressed'] as const;
      const sentiment = sentiments.find((s) => s === parsed.sentiment) ?? 'neutral';
      const components: A2UIComponent[] = [
        {
          id: `live-${ctx.scenarioId}-${ctx.stepIndex}`,
          kind: 'text',
          markdown: parsed.markdown ?? raw,
        },
      ];
      return {
        sense: { intent: parsed.intent ?? 'live.turn', sentiment, confidence: 0.75 },
        plan: { steps: parsed.planSteps ?? ['Respond to the member'] },
        toolCalls: Array.isArray(parsed.toolCalls) ? parsed.toolCalls : [],
        components,
        reflect: { memoryWrites: [], learnings: ['Live-mode turn (governed identically to mock)'] },
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3) : [],
        scenarioComplete: false,
      };
    } catch {
      return this.textTurn(ctx, raw || 'Live mode returned an empty response.');
    }
  }

  private textTurn(ctx: ProviderTurnContext, markdown: string): ProviderTurn {
    return {
      sense: { intent: 'live.unavailable', sentiment: 'neutral', confidence: 1 },
      plan: { steps: ['Explain live-mode status without breaking the demo'] },
      toolCalls: [],
      components: [
        { id: `live-${ctx.scenarioId}-${ctx.stepIndex}`, kind: 'text', markdown },
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: [],
      scenarioComplete: false,
    };
  }
}
