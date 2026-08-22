import { NextResponse } from 'next/server';
import { LIVE_MODEL_ID } from '@virtual-assistant/contracts';
import type { LLMProvider, ProviderTurnContext } from '@virtual-assistant/contracts';

/**
 * Optional live mode (Plan A3 / D-004): the Anthropic key stays server-side;
 * the browser talks to this route, which proxies to the engine's
 * AnthropicProvider behind the same LLMProvider interface. Mock
 * (ScriptedProvider, client-side) is the default — nothing depends on this.
 *
 * The provider factory (`createAnthropicProvider`) is looked up dynamically
 * so the route degrades to a clear 501 if the engine build in a checkout
 * ever lacks the export, instead of breaking the page.
 */
export const dynamic = 'force-dynamic';

async function resolveProviderFactory(): Promise<((model: string) => LLMProvider) | null> {
  const mod: Record<string, unknown> = await import('@virtual-assistant/agent-engine');
  const factory = mod['createAnthropicProvider'];
  return typeof factory === 'function' ? (factory as (model: string) => LLMProvider) : null;
}

export async function GET() {
  const hasKey = Boolean(process.env.ANTHROPIC_API_KEY);
  const factory = hasKey ? await resolveProviderFactory() : null;
  return NextResponse.json({
    available: hasKey && factory !== null,
    model: LIVE_MODEL_ID,
    mode: hasKey && factory !== null ? 'live-capable' : 'mock-only',
  });
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: 'Live mode unavailable: no ANTHROPIC_API_KEY configured server-side.' },
      { status: 503 },
    );
  }
  const factory = await resolveProviderFactory();
  if (!factory) {
    return NextResponse.json(
      { error: 'Live mode unavailable: the engine build in this checkout does not export createAnthropicProvider.' },
      { status: 501 },
    );
  }
  let ctx: ProviderTurnContext;
  try {
    ctx = (await request.json()) as ProviderTurnContext;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  try {
    const provider = factory(LIVE_MODEL_ID);
    const turn = await provider.nextTurn(ctx);
    return NextResponse.json(turn);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Provider turn failed.' },
      { status: 502 },
    );
  }
}
