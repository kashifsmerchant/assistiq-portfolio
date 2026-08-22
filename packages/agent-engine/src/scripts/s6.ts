import { TOOLS } from '@virtual-assistant/contracts';
import { cid, text, type ScenarioScript } from './types';

/**
 * S6 — Eligibility Q&A. A grounded MRI answer with SPD citations and an
 * out-of-pocket estimate, then an intentionally ungroundable question →
 * grounding failure → escalation CTA (GR-CARD-018). The groundingScore on
 * grounded-answer cards is stamped by the ENGINE from the real retrieval —
 * the script's value never survives.
 */
export const S6: ScenarioScript = {
  id: 'S6',
  steps: [
    {
      trigger: null,
      sense: { intent: 'session.greeting', sentiment: 'neutral', confidence: 0.99 },
      plan: ['Open in context and wait for the member'],
      toolCalls: [],
      components: [
        text('s6-open', 'Hi Penny — coverage questions are my favorite kind. What do you want to know?'),
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['Is an MRI covered?'],
      scenarioComplete: false,
    },
    {
      trigger: 'Is an MRI covered?',
      expects: 'chip',
      sense: { intent: 'knowledge.eligibility.mri', sentiment: 'neutral', confidence: 0.97 },
      plan: [
        'Search the official plan documents only — no answering from memory (knowledge-mcp)',
        'Ground every sentence in a cited SPD chunk; the L5 grounding gate has the final word',
        'Add the practical bits: prior auth, cost, and the unused LFSA balance',
      ],
      toolCalls: [
        { tool: TOOLS.searchPlanDocs, input: { query: 'Is an MRI covered?' } },
        { tool: TOOLS.getHsaBalance, input: {} },
      ],
      components: [
        {
          id: cid('s6-answer'),
          kind: 'grounded-answer',
          answerMarkdown:
            '**Yes — MRIs are covered.** In-network, the plan pays **80% of the allowed amount after your deductible**; out-of-network drops to 50% (SPD-12). Two things worth knowing before you book:\n\n' +
            '1. **Prior authorization is required** for non-emergency MRIs — your provider usually files it, and approval typically comes within 72 hours (SPD-13).\n' +
            '2. **Where you scan matters:** freestanding imaging centers often run 40–60% less than hospital-based facilities for the same scan (SPD-13).',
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
          groundingScore: 0.99,
          oopEstimateUsd: 170,
          nudge:
            'Illustrative math: a freestanding-center MRI at ~$850 allowed → your 20% share ≈ $170 once the deductible is met. And a nudge while you\'re budgeting: you still have $412 of unused LFSA this year — eligible dental/vision expenses can soak that up before it forfeits.',
        },
      ],
      reflect: {
        memoryWrites: ['Penny researching MRI coverage'],
        learnings: ['Answer grounded at 0.99 with two SPD citations; cost framing added'],
      },
      suggestions: ['Does my plan cover experimental gene therapy trials in Switzerland?'],
      scenarioComplete: false,
    },
    {
      trigger: 'Does my plan cover experimental gene therapy trials in Switzerland?',
      expects: 'chip',
      sense: { intent: 'knowledge.eligibility.out-of-corpus', sentiment: 'neutral', confidence: 0.94 },
      plan: [
        'Search the official plan documents (knowledge-mcp)',
        'Retrieval is weak → the drafted answer will not clear the 0.95 grounding gate',
        'Never guess about coverage — escalate with full context instead',
      ],
      toolCalls: [
        {
          tool: TOOLS.searchPlanDocs,
          input: { query: 'Does my plan cover experimental gene therapy trials in Switzerland?' },
        },
      ],
      components: [
        // This drafted card is intentionally weakly grounded. The engine stamps
        // the REAL retrieval-derived grounding score; below 0.95 the L5 gate
        // drops it and emits the escalation CTA (GR-CARD-018). It never renders.
        {
          id: cid('s6-weak-answer'),
          kind: 'grounded-answer',
          answerMarkdown:
            'Experimental treatments abroad are generally not covered, though some plans make exceptions for approved clinical trials.',
          citations: [],
          groundingScore: 0.92,
        },
      ],
      reflect: {
        memoryWrites: [],
        learnings: ['Grounding gate held: no citation, no answer — escalation with context instead'],
      },
      suggestions: [],
      scenarioComplete: true,
    },
  ],
};
