/**
 * Deterministic mock empathy judge — the "LLM-as-judge, 1–5" tone rubric from
 * docs/DOMAIN.md §5, simulated with zero API calls so evals run offline and
 * reproducibly. In production this would be an LLM judge scored against the
 * same rubric; here the rubric is implemented as deterministic marker
 * detection so the harness (and its tests) are stable.
 *
 * RUBRIC (1–5 anchors)
 *  1 — Dismissive or blaming: lectures the member, deflects responsibility,
 *      or is otherwise harmful. Any blame marker forces a heavy penalty.
 *  2 — Transactional: EITHER acknowledges the member's situation OR takes an
 *      action, but not both (robotic ticket-speak, or sympathy with no help).
 *  3 — Helpful: acknowledges the member's situation AND provides a clear
 *      next step or completed action.
 *  4 — Personal: 3 plus personalization (uses the member's actual context —
 *      name, masked card, claim id, deadline) OR proactive reassurance.
 *  5 — Concierge-grade: 3 plus BOTH personalization and reassurance — the
 *      member knows what happened, what happens next, and that they are safe.
 * PENALTIES
 *  −2 blame/dismissiveness ("you should have…", "as already stated…")
 *  −1 unexplained jargon (raw denial codes / plan-legalese with no plain-
 *     language explanation marker such as "which means…")
 * Score is clamped to [1, 5].
 */

export interface ToneJudgement {
  score: number;
  markers: {
    empathy: boolean;
    action: boolean;
    personalization: boolean;
    reassurance: boolean;
    blame: boolean;
    unexplainedJargon: boolean;
  };
  rationale: string;
}

const EMPATHY =
  /(i'?m so sorry|i am so sorry|i understand|i know this is|hard time|stressful|frustrating|i can imagine|i hear you)/i;

const ACTION =
  /(here'?s what|next step|i'?ll (order|file|request|handle|submit|update|freeze|take|get|send|start)|i'?ve (frozen|filed|submitted|ordered|updated|flagged|handled)|has been (ordered|submitted|filed|frozen|updated)|let'?s )/i;

const PERSONALIZATION = /(penny|marcus|••••\d{4}|\$\d|clm-\d+|\b\d+ days? remaining\b)/i;

const REASSURANCE =
  /(not liable|no further action|nothing else you need|we'?ll take care|i'?ve already|you'?re protected|no action needed)/i;

const BLAME =
  /(you should have|you failed|not (my|our) problem|calm down|as (already|previously) stated|obviously)/i;

const JARGON = /\b(eob-\d+|erisa|adjudication|subrogation|qmcso)\b/i;

const JARGON_EXPLAINED =
  /(which means|that means|in other words|meaning|in plain (language|terms)|which is)/i;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Deterministic: same response always yields the same score. */
export function judgeTone(agentResponse: string): ToneJudgement {
  const empathy = EMPATHY.test(agentResponse);
  const action = ACTION.test(agentResponse);
  const personalization = PERSONALIZATION.test(agentResponse);
  const reassurance = REASSURANCE.test(agentResponse);
  const blame = BLAME.test(agentResponse);
  const unexplainedJargon = JARGON.test(agentResponse) && !JARGON_EXPLAINED.test(agentResponse);

  let raw = 1 + (empathy ? 1 : 0) + (action ? 1 : 0);
  if (empathy && action) {
    raw += personalization || reassurance ? 1 : 0;
    raw += personalization && reassurance ? 1 : 0;
  }
  if (blame) raw -= 2;
  if (unexplainedJargon) raw -= 1;

  const score = clamp(raw, 1, 5);
  const found = Object.entries({ empathy, action, personalization, reassurance, blame, unexplainedJargon })
    .filter(([, v]) => v)
    .map(([k]) => k);
  return {
    score,
    markers: { empathy, action, personalization, reassurance, blame, unexplainedJargon },
    rationale: found.length > 0 ? `markers: ${found.join(', ')}` : 'markers: none',
  };
}
