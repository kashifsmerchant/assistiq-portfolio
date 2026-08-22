import { TOOLS } from '@virtual-assistant/contracts';
import { cid, text, type ScenarioScript } from './types';

/**
 * S5 — Receipt filing. Photo → auto-extract → confirm 2 fields → submitted.
 * "14 fields → 2 taps."
 */

const CONFIRM_CLAIM_ID = cid('s5-confirm-claim');

export const S5: ScenarioScript = {
  id: 'S5',
  steps: [
    {
      trigger: null,
      sense: { intent: 'session.greeting', sentiment: 'neutral', confidence: 0.99 },
      plan: ['Open in context and wait for the member'],
      toolCalls: [],
      components: [
        text('s5-open', "Hi Penny — what can I do for you?"),
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['I need to file a pharmacy receipt'],
      scenarioComplete: false,
    },
    {
      trigger: 'I need to file a pharmacy receipt',
      expects: 'chip',
      sense: { intent: 'claims.file-receipt', sentiment: 'neutral', confidence: 0.97 },
      plan: ['Ask for the photo — the form-filling is my job, not hers'],
      toolCalls: [],
      components: [
        text(
          's5-ask-photo',
          "Easy. Snap a photo of the receipt (or upload the file) and I'll handle the form — you shouldn't have to type fourteen fields for a pharmacy run.",
        ),
        {
          id: cid('s5-upload'),
          kind: 'receipt-upload',
          status: 'awaiting',
        },
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['Upload receipt-maple-grove.jpg'],
      scenarioComplete: false,
    },
    {
      trigger: 'Upload receipt-maple-grove.jpg',
      expects: 'upload',
      sense: { intent: 'claims.file-receipt.uploaded', sentiment: 'neutral', confidence: 0.98 },
      plan: [
        'Receive the photo (claims-mcp)',
        'OCR-extract the claim fields (claims-mcp)',
        'Pre-fill everything known; ask only what needs human eyes',
      ],
      toolCalls: [
        { tool: TOOLS.uploadDocument, input: { fileLabel: 'receipt-maple-grove.jpg' } },
        { tool: TOOLS.extractReceipt, input: { fileLabel: 'receipt-maple-grove.jpg' } },
      ],
      components: [
        {
          id: cid('s5-extracted'),
          kind: 'receipt-upload',
          status: 'extracted',
          fileLabel: 'receipt-maple-grove.jpg',
          extracted: [
            { field: 'Merchant', value: 'Maple Grove Pharmacy', needsConfirm: false },
            { field: 'Category', value: 'Prescription — LFSA/HSA eligible', needsConfirm: false },
            { field: 'Member', value: 'Penny Alvarez', needsConfirm: false },
            { field: 'Reimburse from', value: 'LFSA (preserves your HSA)', needsConfirm: false },
            { field: 'Amount', value: '$68.42', needsConfirm: true },
            { field: 'Date of service', value: '2026-07-10', needsConfirm: true },
          ],
        },
        text(
          's5-confirm-fields',
          'I read the receipt and filled **12 of the 14 claim fields** from it and your plan profile. Two need your eyes, because money: **Amount $68.42** and **date of service 2026-07-10** — both correct?',
        ),
        {
          id: CONFIRM_CLAIM_ID,
          kind: 'confirmation',
          title: 'Confirm: submit this claim',
          body: '$68.42 · Maple Grove Pharmacy · 2026-07-10 · reimbursed from your LFSA. Claims with complete documentation are typically processed within 3 business days (SPD §9).',
          guardrailId: 'GR-CARD-008',
          confirmLabel: 'Both correct — submit it',
          cancelLabel: 'Let me fix something',
          pendingAction: {
            tool: TOOLS.submitClaim,
            input: { amountUsd: 68.42, merchant: 'Maple Grove Pharmacy', userConfirmed: true },
          },
        },
      ],
      reflect: { memoryWrites: [], learnings: ['12/14 fields auto-filled; only money fields asked'] },
      suggestions: ['Both correct — submit it'],
      scenarioComplete: false,
    },
    {
      trigger: 'Both correct — submit it',
      expects: 'confirm',
      sense: { intent: 'claims.file-receipt.confirmed', sentiment: 'positive', confidence: 0.99 },
      plan: ['Record consent, then submit the claim (P-103)', 'Confirm and recommend the next step'],
      toolCalls: [
        {
          tool: TOOLS.submitClaim,
          input: { amountUsd: 68.42, merchant: 'Maple Grove Pharmacy', userConfirmed: true },
        },
      ],
      components: [
        {
          id: cid('s5-submitted'),
          kind: 'receipt-upload',
          status: 'submitted',
          fileLabel: 'receipt-maple-grove.jpg',
        },
        text(
          's5-close',
          'Claim **CLM-2260** is in — **$68.42** from your LFSA, status **pending**, typically decided within 3 business days (SPD §9). Fourteen fields, two taps ✓ One more thing while we\'re near your LFSA: you still have **$412 unused** this plan year, and it\'s use-it-or-lose-it (SPD §5) — want me to line up eligible expenses before December sneaks up?',
        ),
      ],
      reflect: {
        memoryWrites: ['CLM-2260 filed from receipt photo'],
        learnings: ['Receipt → claim in 2 taps; LFSA forfeiture nudge planted'],
      },
      suggestions: [],
      scenarioComplete: true,
    },
  ],
};
