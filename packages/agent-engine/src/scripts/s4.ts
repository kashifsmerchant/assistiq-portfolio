import { TOOLS } from '@virtual-assistant/contracts';
import { cid, text, type ScenarioScript } from './types';

/**
 * S4 — Claim denied → appeal. Plain-language EOB-197 explanation, one
 * document, one confirmation, appeal filed. "Days → 90 sec."
 */

const CONFIRM_APPEAL_ID = cid('s4-confirm-appeal');

export const S4: ScenarioScript = {
  id: 'S4',
  steps: [
    {
      trigger: null,
      sense: { intent: 'claims.denial.proactive-checkin', sentiment: 'concerned', confidence: 0.96 },
      plan: [
        'Denied claim detected on the account — open in context',
        'Offer the explanation before the member has to ask',
      ],
      toolCalls: [],
      components: [
        text(
          's4-open',
          'Hi Penny — I saw that your claim **CLM-2214** from Lakeview Imaging came back **denied** yesterday. Before you spend a minute decoding the EOB: it looks very fixable. Want me to walk you through it?',
        ),
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['Why was my claim denied?'],
      scenarioComplete: false,
    },
    {
      trigger: 'Why was my claim denied?',
      expects: 'chip',
      sense: { intent: 'claims.denial.explain', sentiment: 'concerned', confidence: 0.97 },
      plan: [
        'Pull CLM-2214 (claims-mcp, member-scoped)',
        'Translate denial code EOB-197 into plain language',
        'Recommend the exact fix',
      ],
      toolCalls: [{ tool: TOOLS.getClaim, input: { claimId: 'CLM-2214' } }],
      components: [
        {
          id: cid('s4-claim'),
          kind: 'claim-status',
          claimId: 'CLM-2214',
          status: 'DENIED',
          amountUsd: 385.0,
          provider: 'Lakeview Imaging Center',
          serviceDate: '2026-06-20',
          deniedReason:
            'EOB-197 — missing itemized receipt: the document submitted shows a total only. Plan rules need procedure-level charges, the provider tax ID, and the date of service.',
          actions: [
            { id: 'upload-itemized', label: 'Upload the itemized receipt' },
            { id: 'explain-more', label: 'What counts as itemized?' },
          ],
        },
        text(
          's4-explain',
          "Here's what **EOB-197** actually means, minus the jargon: the receipt Lakeview sent shows just the total — **$385.00** — but the plan needs the *itemized* version: each procedure with its own charge, the provider's tax ID, and the date of service (SPD §9). **This isn't a judgment on whether the scan was covered — it's a paperwork gap.** The fix: upload the itemized receipt (Lakeview's patient portal has it under Billing → Statements) and I'll file the appeal for you right here.",
        ),
      ],
      reflect: { memoryWrites: [], learnings: ['Denial reason translated to plain language with the exact fix'] },
      suggestions: ['I have it — here you go'],
      scenarioComplete: false,
    },
    {
      trigger: 'I have it — here you go',
      expects: 'upload',
      sense: { intent: 'claims.appeal.document-upload', sentiment: 'neutral', confidence: 0.97 },
      plan: [
        'Attach the itemized receipt to CLM-2214 (claims-mcp)',
        'Verify it satisfies EOB-197 before asking to file',
        'Explicit confirmation before submitting the appeal (GR-CARD-008)',
      ],
      toolCalls: [
        {
          tool: TOOLS.uploadDocument,
          input: { claimId: 'CLM-2214', fileLabel: 'itemized-receipt-lakeview.pdf' },
        },
      ],
      components: [
        text(
          's4-doc-ok',
          "Got it — the itemized receipt shows all four procedure lines, the tax ID, and the June 20 service date. That's exactly what EOB-197 asks for. Ready for me to file the appeal?",
        ),
        {
          id: CONFIRM_APPEAL_ID,
          kind: 'confirmation',
          title: 'Confirm: file a first-level appeal on CLM-2214',
          body: 'The appeal goes to the plan with your new itemized receipt attached and cites EOB-197 as a corrected-documentation appeal. First-level appeals are decided within 30 days (SPD §10).',
          guardrailId: 'GR-CARD-008',
          confirmLabel: 'Yes — submit the appeal',
          cancelLabel: 'Not yet',
          pendingAction: {
            tool: TOOLS.submitAppeal,
            input: { claimId: 'CLM-2214', userConfirmed: true },
          },
        },
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['Yes — submit the appeal'],
      scenarioComplete: false,
    },
    {
      trigger: 'Yes — submit the appeal',
      expects: 'confirm',
      sense: { intent: 'claims.appeal.confirmed', sentiment: 'positive', confidence: 0.99 },
      plan: [
        'Record consent, then submit the appeal (P-103)',
        'Confirm and set expectations: what happens next, by when',
      ],
      toolCalls: [{ tool: TOOLS.submitAppeal, input: { claimId: 'CLM-2214', userConfirmed: true } }],
      components: [
        {
          id: cid('s4-appeal-status'),
          kind: 'claim-status',
          claimId: 'CLM-2214',
          status: 'APPEAL_SUBMITTED',
          amountUsd: 385.0,
          provider: 'Lakeview Imaging Center',
          serviceDate: '2026-06-20',
          actions: [{ id: 'track-appeal', label: 'Track this appeal' }],
        },
        text(
          's4-close',
          "Appeal **APL-2214** is filed ✓ **What happens next:** the plan decides first-level appeals within **30 days** (SPD §10), and corrected-documentation appeals like this one are usually straightforward — the missing paperwork is now in the file. I'm watching it and will message you the moment the decision posts. Total time just now: about 90 seconds.",
        ),
      ],
      reflect: {
        memoryWrites: ['Appeal APL-2214 filed on CLM-2214 with itemized receipt'],
        learnings: ['Explain → document → appeal completed without a phone call'],
      },
      suggestions: [],
      scenarioComplete: true,
    },
  ],
};
