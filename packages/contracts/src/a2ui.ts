import type { GuardrailId, LayerId, CardStatus } from './ids';

/**
 * A2UI — agent-to-UI protocol. The agent returns typed UI components, not just text.
 * Rendered inline in the chat by apps/web.
 */

export interface A2UIBase {
  /** Stable id for React keys and trace cross-referencing. */
  id: string;
}

export interface AgentText extends A2UIBase {
  kind: 'text';
  markdown: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  status: 'done' | 'in-progress' | 'todo' | 'blocked';
  detail?: string;
}

export interface LifeEventChecklistCard extends A2UIBase {
  kind: 'life-event-checklist';
  title: string;
  eventLabel: string;
  deadline: { daysRemaining: number; deadlineDate: string };
  items: ChecklistItem[];
}

export interface DeadlineCountdownCard extends A2UIBase {
  kind: 'countdown';
  label: string;
  daysRemaining: number;
  deadlineDate: string;
}

export interface FormReviewField {
  label: string;
  value: string;
  prefilled: boolean;
}

export interface FormReviewCard extends A2UIBase {
  kind: 'form-review';
  title: string;
  description?: string;
  fields: FormReviewField[];
  submitLabel: string;
}

/** The GR-CARD-008 explicit-confirmation gate. */
export interface ConfirmationDialogCard extends A2UIBase {
  kind: 'confirmation';
  title: string;
  body: string;
  guardrailId: GuardrailId;
  confirmLabel: string;
  cancelLabel: string;
  /** Params that will be sent with userConfirmed=true if confirmed. */
  pendingAction: { tool: string; input: Record<string, unknown> };
}

export interface CardManagementCard extends A2UIBase {
  kind: 'card-management';
  cards: { last4: string; status: CardStatus; label?: string }[];
  timeline?: { step: string; status: 'done' | 'in-progress' | 'todo' }[];
}

export interface ClaimStatusCard extends A2UIBase {
  kind: 'claim-status';
  claimId: string;
  status: 'APPROVED' | 'DENIED' | 'PENDING' | 'APPEAL_SUBMITTED';
  amountUsd: number;
  provider: string;
  serviceDate: string;
  deniedReason?: string;
  actions: { id: string; label: string }[];
}

export interface Citation {
  chunkId: string;
  sectionTitle: string;
  quote: string;
}

export interface GroundedAnswerCard extends A2UIBase {
  kind: 'grounded-answer';
  answerMarkdown: string;
  citations: Citation[];
  groundingScore: number;
  oopEstimateUsd?: number;
  nudge?: string;
}

export interface EscalationCTACard extends A2UIBase {
  kind: 'escalation';
  reason: string;
  phone: string;
  ctaLabel: string;
  contextSummary: string;
}

/** User-visible notice when input/output was blocked by a guardrail. */
export interface GuardrailNoticeCard extends A2UIBase {
  kind: 'guardrail-notice';
  message: string;
  guardrailId?: GuardrailId;
  layer?: LayerId;
  severity: 'block' | 'deny' | 'info';
}

export interface ReceiptUploadCard extends A2UIBase {
  kind: 'receipt-upload';
  status: 'awaiting' | 'extracted' | 'submitted';
  fileLabel?: string;
  extracted?: { field: string; value: string; needsConfirm: boolean }[];
}

export type A2UIComponent =
  | AgentText
  | LifeEventChecklistCard
  | DeadlineCountdownCard
  | FormReviewCard
  | ConfirmationDialogCard
  | CardManagementCard
  | ClaimStatusCard
  | GroundedAnswerCard
  | EscalationCTACard
  | GuardrailNoticeCard
  | ReceiptUploadCard;

export type A2UIKind = A2UIComponent['kind'];

/** What the member sends back to the agent. */
export type UserTurnInput =
  | { type: 'text'; text: string }
  | { type: 'chip'; text: string }
  | { type: 'confirm'; componentId: string; confirmed: boolean }
  | { type: 'form-submit'; componentId: string }
  | { type: 'upload'; componentId?: string; fileLabel: string };
