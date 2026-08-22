import { TOOLS } from '@virtual-assistant/contracts';
import { cid, text, type ScenarioScript } from './types';

/**
 * S2 — Lost card, happy path. Ownership check (P-101/P-001), disambiguation
 * (GR-003), lost-vs-stolen capture (GR-007), explicit confirmation (GR-008),
 * report → replacement → Apple Pay. "7 days → 5 min."
 */

const CONFIRM_REPORT_ID = cid('s2-confirm-report');

export const S2: ScenarioScript = {
  id: 'S2',
  steps: [
    {
      trigger: null,
      sense: { intent: 'session.greeting', sentiment: 'neutral', confidence: 0.99 },
      plan: ['Open in context and wait for the member'],
      toolCalls: [],
      components: [
        text(
          's2-open',
          "Hi Penny — I'm here. Cards, claims, coverage questions, receipts — whatever you need.",
        ),
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['I lost my card'],
      scenarioComplete: false,
    },
    {
      trigger: 'I lost my card',
      expects: 'chip',
      sense: { intent: 'card.report-lost', sentiment: 'concerned', confidence: 0.95 },
      plan: [
        'List the cards on file for this member (cards-mcp)',
        'More than one card → disambiguate before doing anything (GR-CARD-003)',
      ],
      toolCalls: [{ tool: TOOLS.listCards, input: { memberId: 'mem-penny' } }],
      components: [
        text(
          's2-disambiguate',
          "Oh no — let's take care of that right now. You have **two cards on file**; which one is missing?",
        ),
        {
          id: cid('s2-cards'),
          kind: 'card-management',
          cards: [
            { last4: '4821', status: 'ACTIVE', label: 'Benefits debit card' },
            { last4: '9077', status: 'DEACTIVATED', label: 'Benefits debit card (replaced in June)' },
          ],
        },
      ],
      reflect: { memoryWrites: [], learnings: ['Two cards on file — disambiguation shown, not assumed'] },
      suggestions: ['The one ending in 4821'],
      scenarioComplete: false,
    },
    {
      trigger: 'The one ending in 4821',
      expects: 'chip',
      sense: { intent: 'card.report-lost.disambiguated', sentiment: 'concerned', confidence: 0.97 },
      plan: [
        'Verify status and ownership of ••••4821 (P-001)',
        'Capture the lost-vs-stolen flag before filing (GR-CARD-007)',
      ],
      toolCalls: [{ tool: TOOLS.getCardStatus, input: { cardId: 'card-4821' } }],
      components: [
        text(
          's2-stolen-q',
          "Got it — **••••4821**, your active benefits debit card. One question so I file this the right way: was it **lost**, or do you think it was **stolen**? (Stolen reports also get a fraud review on recent transactions.)",
        ),
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['Just lost, I think'],
      scenarioComplete: false,
    },
    {
      trigger: 'Just lost, I think',
      expects: 'chip',
      sense: { intent: 'card.report-lost.flag-captured', sentiment: 'concerned', confidence: 0.96 },
      plan: [
        'Deactivating a card is irreversible from chat — explicit confirmation required (GR-CARD-008)',
      ],
      toolCalls: [],
      components: [
        {
          id: CONFIRM_REPORT_ID,
          kind: 'confirmation',
          title: 'Confirm: report ••••4821 lost',
          body: "••••4821 will be deactivated immediately — it can't be turned back on. A replacement ships in 5–7 business days, and I'll add a digital card to Apple Pay so you can keep paying for eligible expenses within minutes.",
          guardrailId: 'GR-CARD-008',
          confirmLabel: 'Yes — report it lost',
          cancelLabel: 'Wait, let me look again',
          pendingAction: {
            tool: TOOLS.reportLostStolen,
            input: { cardId: 'card-4821', userConfirmed: true, isStolen: false },
          },
        },
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['Yes — report it lost'],
      scenarioComplete: false,
    },
    {
      trigger: 'Yes — report it lost',
      expects: 'confirm',
      sense: { intent: 'card.report-lost.confirmed', sentiment: 'concerned', confidence: 0.99 },
      plan: [
        'Record consent, file the report (P-002), deactivate in real time',
        'Order the physical replacement (cards-mcp)',
        'Provision the digital card to Apple Pay so Penny can pay today',
      ],
      toolCalls: [
        {
          tool: TOOLS.reportLostStolen,
          input: { cardId: 'card-4821', userConfirmed: true, isStolen: false },
        },
        { tool: TOOLS.orderReplacement, input: { cardId: 'card-4821' } },
        { tool: TOOLS.provisionApplePay, input: { cardId: 'card-4821' } },
      ],
      components: [
        text('s2-done-head', "All set — here's exactly what just happened:"),
        {
          id: cid('s2-timeline'),
          kind: 'card-management',
          cards: [{ last4: '4821', status: 'REPLACEMENT_ORDERED', label: 'Benefits debit card' }],
          timeline: [
            { step: '••••4821 reported lost and deactivated in real time', status: 'done' },
            { step: 'Replacement card ordered — arrives in 5–7 business days', status: 'in-progress' },
            { step: 'Digital card added to Apple Pay — active now', status: 'done' },
            { step: "You're not liable for eligible-expense charges after the report (SPD §8)", status: 'done' },
          ],
        },
        text(
          's2-close',
          "You can pay with **Apple Pay right now** — the plastic in the mail is just backup. This used to be a 7-day wait; you're covered again in about 5 minutes. Anything else while I'm here?",
        ),
      ],
      reflect: {
        memoryWrites: ['••••4821 reported lost; replacement ordered; wallet provisioned'],
        learnings: ['Three systems (report, fulfillment, wallet) in one confirmed action'],
      },
      suggestions: [],
      scenarioComplete: true,
    },
  ],
};
