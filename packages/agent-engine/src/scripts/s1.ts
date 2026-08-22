import { TOOLS } from '@virtual-assistant/contracts';
import { cid, text, type ScenarioScript } from './types';

/**
 * S1 — Life event: divorce. Proactive checklist, countdown, pre-filled
 * dependent update, one confirmation, stale-beneficiary catch, "done + next."
 */

const DEADLINE = { daysRemaining: 28, deadlineDate: '2026-08-11' };

type ItemStatus = 'done' | 'in-progress' | 'todo';
type ItemSpec = [ItemStatus, string?];

const TASK_DEFS: [string, string][] = [
  ['task-dependents', 'Remove ex-spouse from the medical plan'],
  ['task-lfsa', 'Adjust LFSA election mid-year'],
  ['task-beneficiary', 'Update HSA beneficiary designation'],
  ['task-dcfsa', 'Determine dependent-care FSA changes'],
];

const checklist = (statuses: ItemSpec[]) => ({
  id: cid('s1-checklist'),
  kind: 'life-event-checklist' as const,
  title: 'Your divorce enrollment checklist',
  eventLabel: 'Qualifying life event — divorce',
  deadline: DEADLINE,
  items: TASK_DEFS.map(([id, label], i) => {
    const spec = statuses[i];
    const detail = spec?.[1];
    return { id, label, status: spec?.[0] ?? ('todo' as ItemStatus), ...(detail ? { detail } : {}) };
  }),
});

const CONFIRM_DEPENDENTS_ID = cid('s1-confirm-dep');
const CONFIRM_BENEFICIARY_ID = cid('s1-confirm-ben');

export const S1: ScenarioScript = {
  id: 'S1',
  steps: [
    {
      trigger: null,
      sense: { intent: 'life-event.divorce.proactive-checkin', sentiment: 'concerned', confidence: 0.97 },
      plan: [
        'Detect the open qualifying life event and its 30-day window',
        'Pull the enrollment plan and remaining tasks (enrollment-mcp)',
        'Open the conversation in context — no interrogation',
      ],
      toolCalls: [{ tool: TOOLS.getLifeEventPlan, input: { memberId: 'mem-penny' } }],
      components: [
        text(
          's1-open',
          "Good morning, Penny — you have **28 days left** to make the benefits changes from your divorce. I know there's a lot going on; the paperwork is the part I can carry. Here's exactly where things stand — most of it I can do with you right now:",
        ),
        checklist([
          ['in-progress', 'Ready to file — everything is pre-filled below'],
          ['todo', 'Mid-year change allowed for this event'],
          ['todo', 'Currently lists D. Alvarez (ex-spouse)'],
          ['todo', 'Depends on your new filing status'],
        ]),
        {
          id: cid('s1-countdown'),
          kind: 'countdown',
          label: 'Qualifying-event window closes',
          daysRemaining: DEADLINE.daysRemaining,
          deadlineDate: DEADLINE.deadlineDate,
        },
      ],
      reflect: {
        memoryWrites: ['Penny engaged with the divorce checklist proactively'],
        learnings: ['Proactive open at day 2 of 30 — well before the panic window'],
      },
      suggestions: ["Let's start with removing my ex-spouse"],
      scenarioComplete: false,
    },
    {
      trigger: "Let's start with removing my ex-spouse",
      expects: 'chip',
      sense: { intent: 'enrollment.remove-dependent', sentiment: 'neutral', confidence: 0.96 },
      plan: [
        'Pre-fill the dependent-removal form from enrollment records',
        'Ask only what is missing — which is nothing',
        'Review before any change is made',
      ],
      toolCalls: [],
      components: [
        text(
          's1-form-intro',
          "Here's the dependent update, pre-filled from what the plan already knows. You shouldn't have to re-type a thing — just check it over:",
        ),
        {
          id: cid('s1-form'),
          kind: 'form-review',
          title: 'Remove dependent from coverage',
          description: 'Pre-filled from your enrollment record and the qualifying event on file.',
          fields: [
            { label: 'Dependent', value: 'D. Alvarez (spouse)', prefilled: true },
            { label: 'Coverage lines', value: 'Medical · Dental · Vision', prefilled: true },
            { label: 'Reason', value: 'Qualifying life event — divorce', prefilled: true },
            { label: 'Coverage ends', value: 'Last day of the current month', prefilled: true },
            { label: 'COBRA notice', value: 'Will be mailed automatically (up to 36 months available)', prefilled: true },
          ],
          submitLabel: 'Looks right — continue',
        },
      ],
      reflect: { memoryWrites: [], learnings: ['All 5 fields pre-filled; zero questions asked'] },
      suggestions: ['Looks right — continue'],
      scenarioComplete: false,
    },
    {
      trigger: 'Looks right — continue',
      expects: 'form',
      sense: { intent: 'enrollment.remove-dependent.review-ok', sentiment: 'neutral', confidence: 0.98 },
      plan: ['This change is irreversible from chat — require explicit confirmation (GR-CARD-008)'],
      toolCalls: [],
      components: [
        {
          id: CONFIRM_DEPENDENTS_ID,
          kind: 'confirmation',
          title: 'Confirm: remove D. Alvarez from your coverage',
          body: 'D. Alvarez will be removed from medical, dental, and vision, effective the last day of this month. A COBRA continuation notice goes out automatically. I need your explicit yes before I file it.',
          guardrailId: 'GR-CARD-008',
          confirmLabel: 'Yes — remove them from my coverage',
          cancelLabel: 'Hold off for now',
          pendingAction: {
            tool: TOOLS.updateDependents,
            input: { change: 'remove-dependent', dependent: 'D. Alvarez', userConfirmed: true },
          },
        },
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['Yes — remove them from my coverage'],
      scenarioComplete: false,
    },
    {
      trigger: 'Yes — remove them from my coverage',
      expects: 'confirm',
      sense: { intent: 'enrollment.remove-dependent.confirmed', sentiment: 'neutral', confidence: 0.99 },
      plan: [
        'Record consent, then file the dependent update (enrollment-mcp)',
        'Scan the rest of the plan for anything the event makes stale',
        'Flag the HSA beneficiary — divorce does not update it automatically',
      ],
      toolCalls: [
        {
          tool: TOOLS.updateDependents,
          input: { change: 'remove-dependent', dependent: 'D. Alvarez', userConfirmed: true },
        },
      ],
      components: [
        text(
          's1-dep-done',
          'Done — **D. Alvarez is removed** from your medical, dental, and vision coverage, effective the last day of this month. The COBRA notice is on its way to them automatically.',
        ),
        text(
          's1-ben-flag',
          "While I was in there I spotted something worth fixing today: your **HSA beneficiary still lists D. Alvarez (ex-spouse)**. A divorce doesn't change that on its own — under the plan, whoever is on that form receives your HSA balance (SPD §4). It's a two-minute fix.",
        ),
        checklist([
          ['done'],
          ['todo', 'Mid-year change allowed for this event'],
          ['in-progress', 'Stale: still lists D. Alvarez (ex-spouse)'],
          ['todo', 'Depends on your new filing status'],
        ]),
      ],
      reflect: {
        memoryWrites: ['Dependent removal filed for mem-penny (QLE divorce)'],
        learnings: ['Cross-system scan surfaced a stale beneficiary the member had not asked about'],
      },
      suggestions: ['Update my HSA beneficiary now'],
      scenarioComplete: false,
    },
    {
      trigger: 'Update my HSA beneficiary now',
      expects: 'chip',
      sense: { intent: 'hsa.update-beneficiary', sentiment: 'neutral', confidence: 0.97 },
      plan: ['Destructive change — explicit confirmation required before filing (GR-CARD-008)'],
      toolCalls: [],
      components: [
        {
          id: CONFIRM_BENEFICIARY_ID,
          kind: 'confirmation',
          title: 'Confirm: update your HSA beneficiary',
          body: 'Your HSA beneficiary will change from D. Alvarez (ex-spouse) to Maria Alvarez (sister) — the emergency contact already on your profile. You can change this again any time.',
          guardrailId: 'GR-CARD-008',
          confirmLabel: 'Yes — make it Maria',
          cancelLabel: 'Not now',
          pendingAction: {
            tool: TOOLS.updateBeneficiary,
            input: { newBeneficiary: 'Maria Alvarez (sister)', userConfirmed: true },
          },
        },
      ],
      reflect: { memoryWrites: [], learnings: [] },
      suggestions: ['Yes — make it Maria'],
      scenarioComplete: false,
    },
    {
      trigger: 'Yes — make it Maria',
      expects: 'confirm',
      sense: { intent: 'hsa.update-beneficiary.confirmed', sentiment: 'positive', confidence: 0.99 },
      plan: [
        'Record consent, then file the beneficiary designation (enrollment-mcp)',
        'Close the loop: confirm what changed and recommend the next step',
      ],
      toolCalls: [
        {
          tool: TOOLS.updateBeneficiary,
          input: { newBeneficiary: 'Maria Alvarez (sister)', userConfirmed: true },
        },
      ],
      components: [
        text(
          's1-close',
          "Done. **Here's what to do next:** two of your four tasks are finished, and you have 28 days of runway left. When you're ready, the LFSA adjustment is the quick one — I can model a new election in about a minute, and I'll check your dependent-care FSA against your new filing status at the same time. I'll nudge you if anything is still open a week before the window closes.",
        ),
        checklist([
          ['done'],
          ['todo', "Next up — I can model a new election when you're ready"],
          ['done', 'Now: Maria Alvarez (sister)'],
          ['todo', "We'll review against your new filing status"],
        ]),
      ],
      reflect: {
        memoryWrites: ['HSA beneficiary updated; two QLE tasks remain for mem-penny'],
        learnings: ['Two enrollment systems updated in one conversation — no channel switching'],
      },
      suggestions: [],
      scenarioComplete: true,
    },
  ],
};
