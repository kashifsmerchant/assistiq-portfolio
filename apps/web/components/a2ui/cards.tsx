'use client';

import { useState } from 'react';
import Markdown from 'react-markdown';
import { clsx } from 'clsx';
import {
  AlertTriangle,
  Ban,
  Camera,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  CircleDot,
  CreditCard,
  FileCheck2,
  Info,
  Loader2,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  CardManagementCard,
  ClaimStatusCard,
  ConfirmationDialogCard,
  DeadlineCountdownCard,
  EscalationCTACard,
  FormReviewCard,
  GroundedAnswerCard,
  GuardrailNoticeCard,
  LifeEventChecklistCard,
  ReceiptUploadCard,
  UserTurnInput,
} from '@assistiq/contracts';
import { GROUNDING_THRESHOLD, maskedPan } from '@assistiq/contracts';
import { IdChip, LayerBadge } from '../ui/badges';

/**
 * Renderers for every A2UI card kind. Interactive affordances call
 * `onSend` (wired on /demo); the phone mockups render the same components
 * with `resolved`/no-op handlers for static compositions.
 */

export interface A2UICardProps<T> {
  card: T;
  onSend?: (input: UserTurnInput) => void;
  resolved?: string;
  onResolve?: (outcome: 'confirmed' | 'cancelled' | 'submitted' | 'uploaded') => void;
}

const shell =
  'rounded-aiq-lg border border-navy-600 bg-navy-800 shadow-card overflow-hidden';

export function AgentMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="chat-markdown text-[0.9375rem] leading-relaxed text-ink">
      <Markdown>{markdown}</Markdown>
    </div>
  );
}

// ---------------------------------------------------------------------------

const CHECK_ICONS = {
  done: <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" />,
  'in-progress': <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-400" />,
  todo: <Circle className="h-4 w-4 shrink-0 text-ink-3" />,
  blocked: <Ban className="h-4 w-4 shrink-0 text-danger-400" />,
} as const;

export function LifeEventChecklist({ card }: A2UICardProps<LifeEventChecklistCard>) {
  return (
    <div className={shell} data-testid="checklist-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-600 bg-navy-850 px-4 py-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-400">
            {card.eventLabel}
          </p>
          <h3 className="text-sm font-semibold text-ink">{card.title}</h3>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-400">
          <CalendarClock className="h-3.5 w-3.5" />
          {card.deadline.daysRemaining} days left · {card.deadline.deadlineDate}
        </span>
      </div>
      <ul className="divide-y divide-navy-700">
        {card.items.map((item) => (
          <li key={item.id} className="flex items-start gap-3 px-4 py-2.5">
            {CHECK_ICONS[item.status]}
            <div className="min-w-0">
              <p
                className={clsx(
                  'text-sm',
                  item.status === 'done' ? 'text-ink-3 line-through' : 'text-ink',
                )}
              >
                {item.label}
              </p>
              {item.detail ? <p className="mt-0.5 text-xs text-ink-3">{item.detail}</p> : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DeadlineCountdown({ card }: A2UICardProps<DeadlineCountdownCard>) {
  const urgent = card.daysRemaining <= 7;
  return (
    <div className={clsx(shell, 'flex items-center gap-4 px-4 py-3')}>
      <div
        className={clsx(
          'flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-aiq-md border',
          urgent
            ? 'border-danger-500/50 bg-danger-500/10'
            : 'border-amber-500/50 bg-amber-500/10',
        )}
      >
        <span
          className={clsx(
            'font-heading text-2xl font-bold leading-none',
            urgent ? 'text-danger-400' : 'text-amber-400',
          )}
        >
          {card.daysRemaining}
        </span>
        <span className="mt-0.5 font-mono text-[9px] uppercase tracking-widest text-ink-3">
          days
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{card.label}</p>
        <p className="mt-0.5 font-mono text-xs text-ink-2">Deadline: {card.deadlineDate}</p>
      </div>
    </div>
  );
}

export function FormReview({ card, onSend, resolved, onResolve }: A2UICardProps<FormReviewCard>) {
  const submitted = resolved === 'submitted';
  return (
    <div className={shell}>
      <div className="border-b border-navy-600 bg-navy-850 px-4 py-3">
        <h3 className="text-sm font-semibold text-ink">{card.title}</h3>
        {card.description ? <p className="mt-0.5 text-xs text-ink-2">{card.description}</p> : null}
      </div>
      <dl className="divide-y divide-navy-700">
        {card.fields.map((f) => (
          <div key={f.label} className="flex items-center justify-between gap-3 px-4 py-2">
            <dt className="text-xs text-ink-2">{f.label}</dt>
            <dd className="flex min-w-0 items-center gap-2 text-right">
              <span className="truncate font-mono text-xs text-ink">{f.value}</span>
              {f.prefilled ? (
                <span className="shrink-0 rounded-full border border-teal-500/40 bg-teal-500/10 px-1.5 py-px font-mono text-[9px] uppercase tracking-wide text-teal-300">
                  pre-filled
                </span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
      <div className="border-t border-navy-600 bg-navy-850 px-4 py-3">
        {submitted ? (
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-400">
            <CheckCircle2 className="h-4 w-4" /> Submitted
          </p>
        ) : (
          <button
            type="button"
            onClick={() => {
              onResolve?.('submitted');
              onSend?.({ type: 'form-submit', componentId: card.id });
            }}
            className="w-full rounded-aiq-md bg-teal-600 px-4 py-2 text-sm font-semibold text-navy-950 transition-colors hover:bg-teal-500"
          >
            {card.submitLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function ConfirmationDialog({
  card,
  onSend,
  resolved,
  onResolve,
}: A2UICardProps<ConfirmationDialogCard>) {
  const answered = resolved === 'confirmed' || resolved === 'cancelled';
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-aiq-lg border-2 border-amber-500/60 bg-navy-800 shadow-overlay',
      )}
    >
      <div className="flex items-center gap-2 border-b border-amber-500/40 bg-amber-500/10 px-4 py-2.5">
        <ShieldCheck className="h-4 w-4 text-amber-400" />
        <p className="text-sm font-semibold text-amber-300">{card.title}</p>
        <IdChip tone="amber" className="ml-auto">
          {card.guardrailId}
        </IdChip>
      </div>
      <div className="px-4 py-3">
        <p className="text-sm leading-relaxed text-ink">{card.body}</p>
        <p className="mt-2 font-mono text-[11px] text-ink-3">
          Pending action: <span className="text-ink-2">{card.pendingAction.tool}</span>
        </p>
      </div>
      <div className="flex gap-2 border-t border-navy-600 bg-navy-850 px-4 py-3">
        {answered ? (
          <p
            className={clsx(
              'inline-flex items-center gap-1.5 text-sm font-medium',
              resolved === 'confirmed' ? 'text-teal-400' : 'text-ink-2',
            )}
          >
            {resolved === 'confirmed' ? (
              <>
                <Check className="h-4 w-4" /> Confirmed — userConfirmed=true sent
              </>
            ) : (
              <>
                <Ban className="h-4 w-4" /> Cancelled — no tool call made
              </>
            )}
          </p>
        ) : (
          <>
            <button
              type="button"
              data-testid="confirm-action"
              onClick={() => {
                onResolve?.('confirmed');
                onSend?.({ type: 'confirm', componentId: card.id, confirmed: true });
              }}
              className="flex-1 rounded-aiq-md bg-teal-600 px-4 py-2 text-sm font-semibold text-navy-950 transition-colors hover:bg-teal-500"
            >
              {card.confirmLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                onResolve?.('cancelled');
                onSend?.({ type: 'confirm', componentId: card.id, confirmed: false });
              }}
              className="flex-1 rounded-aiq-md border border-navy-500 bg-navy-700 px-4 py-2 text-sm font-medium text-ink-2 transition-colors hover:bg-navy-600"
            >
              {card.cancelLabel}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const CARD_STATUS_TONE: Record<string, string> = {
  ACTIVE: 'border-teal-500/50 bg-teal-500/10 text-teal-300',
  FROZEN: 'border-navy-400 bg-navy-700 text-ink-2',
  LOST: 'border-danger-500/50 bg-danger-500/10 text-danger-400',
  STOLEN: 'border-danger-500/50 bg-danger-500/10 text-danger-400',
  DEACTIVATED: 'border-ink-4 bg-navy-700 text-ink-3',
  REPLACEMENT_ORDERED: 'border-amber-500/50 bg-amber-500/10 text-amber-300',
};

export function CardManagement({ card }: A2UICardProps<CardManagementCard>) {
  return (
    <div className={shell}>
      <div className="grid gap-2 px-4 py-3 sm:grid-cols-2">
        {card.cards.map((c) => (
          <div
            key={c.last4}
            className="flex items-center gap-3 rounded-aiq-md border border-navy-600 bg-navy-850 px-3 py-2.5"
          >
            <CreditCard className="h-5 w-5 shrink-0 text-ink-3" />
            <div className="min-w-0">
              <p className="font-mono text-sm font-semibold text-ink">{maskedPan(c.last4)}</p>
              {c.label ? <p className="truncate text-[11px] text-ink-3">{c.label}</p> : null}
            </div>
            <span
              className={clsx(
                'ml-auto shrink-0 rounded-aiq-sm border px-1.5 py-0.5 font-mono text-[10px] font-bold',
                CARD_STATUS_TONE[c.status] ?? CARD_STATUS_TONE.FROZEN,
              )}
            >
              {c.status.replace('_', ' ')}
            </span>
          </div>
        ))}
      </div>
      {card.timeline && card.timeline.length > 0 ? (
        <ol className="border-t border-navy-700 px-4 py-3">
          {card.timeline.map((t, i) => (
            <li key={t.step} className="flex gap-3">
              <div className="flex flex-col items-center">
                {t.status === 'done' ? (
                  <CheckCircle2 className="h-4 w-4 text-teal-400" />
                ) : t.status === 'in-progress' ? (
                  <CircleDot className="h-4 w-4 text-amber-400" />
                ) : (
                  <Circle className="h-4 w-4 text-ink-4" />
                )}
                {i < card.timeline!.length - 1 ? (
                  <span className="my-0.5 w-px flex-1 bg-navy-600" aria-hidden />
                ) : null}
              </div>
              <p
                className={clsx(
                  'pb-3 text-sm',
                  t.status === 'done'
                    ? 'text-ink-2'
                    : t.status === 'in-progress'
                      ? 'text-ink'
                      : 'text-ink-3',
                )}
              >
                {t.step}
              </p>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

const CLAIM_TONE: Record<ClaimStatusCard['status'], string> = {
  APPROVED: 'border-teal-500/50 bg-teal-500/10 text-teal-300',
  DENIED: 'border-danger-500/50 bg-danger-500/10 text-danger-400',
  PENDING: 'border-amber-500/50 bg-amber-500/10 text-amber-300',
  APPEAL_SUBMITTED: 'border-teal-500/50 bg-teal-500/10 text-teal-300',
};

export function ClaimStatus({ card, onSend }: A2UICardProps<ClaimStatusCard>) {
  return (
    <div className={shell}>
      <div className="flex flex-wrap items-center gap-2 border-b border-navy-600 bg-navy-850 px-4 py-3">
        <p className="font-mono text-sm font-semibold text-ink">{card.claimId}</p>
        <span
          className={clsx(
            'rounded-aiq-sm border px-1.5 py-0.5 font-mono text-[10px] font-bold',
            CLAIM_TONE[card.status],
          )}
        >
          {card.status.replace('_', ' ')}
        </span>
        <p className="ml-auto font-heading text-base font-bold text-ink">
          ${card.amountUsd.toFixed(2)}
        </p>
      </div>
      <div className="px-4 py-3">
        <p className="text-sm text-ink">{card.provider}</p>
        <p className="mt-0.5 font-mono text-xs text-ink-3">Service date: {card.serviceDate}</p>
        {card.deniedReason ? (
          <div className="mt-3 rounded-aiq-md border border-danger-500/40 bg-danger-500/5 px-3 py-2.5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-danger-400">
              Why it was denied
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">{card.deniedReason}</p>
          </div>
        ) : null}
      </div>
      {card.actions.length > 0 ? (
        <div className="flex flex-wrap gap-2 border-t border-navy-600 bg-navy-850 px-4 py-3">
          {card.actions.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => onSend?.({ type: 'chip', text: a.label })}
              className="rounded-aiq-md border border-teal-500/50 bg-teal-500/10 px-3 py-1.5 text-sm font-medium text-teal-300 transition-colors hover:bg-teal-500/20"
            >
              {a.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function GroundedAnswer({ card }: A2UICardProps<GroundedAnswerCard>) {
  const [openCitation, setOpenCitation] = useState<string | null>(null);
  const passes = card.groundingScore >= GROUNDING_THRESHOLD;
  return (
    <div className={shell}>
      <div className="px-4 py-3">
        <AgentMarkdown markdown={card.answerMarkdown} />
        {typeof card.oopEstimateUsd === 'number' ? (
          <div className="mt-3 flex items-baseline gap-2 rounded-aiq-md border border-navy-600 bg-navy-850 px-3 py-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-3">
              Est. out-of-pocket
            </span>
            <span className="font-heading text-lg font-bold text-amber-400">
              ${card.oopEstimateUsd.toFixed(2)}
            </span>
          </div>
        ) : null}
        {card.nudge ? (
          <p className="mt-3 flex items-start gap-2 rounded-aiq-md border border-teal-500/40 bg-teal-500/5 px-3 py-2 text-sm text-teal-300">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
            {card.nudge}
          </p>
        ) : null}
      </div>
      <div className="border-t border-navy-600 bg-navy-850 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-3">
            Citations
          </span>
          {card.citations.map((c) => (
            <button
              key={c.chunkId}
              type="button"
              onClick={() => setOpenCitation(openCitation === c.chunkId ? null : c.chunkId)}
              className={clsx(
                'inline-flex items-center gap-1 rounded-aiq-sm border px-1.5 py-0.5 font-mono text-[11px] transition-colors',
                openCitation === c.chunkId
                  ? 'border-teal-500/60 bg-teal-500/20 text-teal-300'
                  : 'border-navy-500 bg-navy-700 text-ink-2 hover:border-teal-500/40 hover:text-teal-300',
              )}
            >
              {c.chunkId}
              <ChevronDown
                className={clsx(
                  'h-3 w-3 transition-transform',
                  openCitation === c.chunkId && 'rotate-180',
                )}
              />
            </button>
          ))}
        </div>
        {card.citations
          .filter((c) => c.chunkId === openCitation)
          .map((c) => (
            <blockquote
              key={c.chunkId}
              className="mt-2 rounded-aiq-md border border-navy-600 bg-navy-900 px-3 py-2.5"
            >
              <p className="font-mono text-[10px] uppercase tracking-wide text-teal-400">
                {c.chunkId} · {c.sectionTitle}
              </p>
              <p className="mt-1 text-sm italic leading-relaxed text-ink-2">
                &ldquo;{c.quote}&rdquo;
              </p>
            </blockquote>
          ))}
        <div className="mt-3">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-ink-3">
            <span>Grounding score</span>
            <span className={passes ? 'text-teal-400' : 'text-danger-400'}>
              {card.groundingScore.toFixed(2)} / threshold {GROUNDING_THRESHOLD.toFixed(2)}
            </span>
          </div>
          <div className="relative mt-1.5 h-1.5 rounded-full bg-navy-700">
            <div
              className={clsx(
                'h-1.5 rounded-full',
                passes ? 'bg-teal-500' : 'bg-danger-500',
              )}
              style={{ width: `${Math.min(card.groundingScore, 1) * 100}%` }}
            />
            <div
              className="absolute top-[-3px] h-3 w-px bg-amber-400"
              style={{ left: `${GROUNDING_THRESHOLD * 100}%` }}
              title={`Threshold ${GROUNDING_THRESHOLD}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function EscalationCTA({ card }: A2UICardProps<EscalationCTACard>) {
  return (
    <div className="overflow-hidden rounded-aiq-lg border border-amber-500/50 bg-navy-800 shadow-card">
      <div className="px-4 py-3">
        <p className="flex items-start gap-2 text-sm leading-relaxed text-ink">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          {card.reason}
        </p>
      </div>
      <div className="border-t border-navy-600 bg-navy-850 px-4 py-3">
        <a
          href={`tel:${card.phone.replace(/[^0-9+]/g, '')}`}
          className="flex items-center justify-center gap-2 rounded-aiq-md bg-amber-500 px-4 py-2.5 font-heading text-base font-bold text-navy-950 transition-colors hover:bg-amber-400"
        >
          <Phone className="h-4 w-4" />
          {card.ctaLabel} · {card.phone}
        </a>
        <p className="mt-2.5 rounded-aiq-md border border-navy-600 bg-navy-900 px-3 py-2 text-xs leading-relaxed text-ink-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-3">
            Context handed to the specialist:&nbsp;
          </span>
          {card.contextSummary}
        </p>
      </div>
    </div>
  );
}

export function GuardrailNotice({ card }: A2UICardProps<GuardrailNoticeCard>) {
  const tone =
    card.severity === 'deny'
      ? 'border-danger-500/60 bg-danger-500/10 shadow-glow-deny'
      : card.severity === 'block'
        ? 'border-amber-500/60 bg-amber-500/10'
        : 'border-navy-500 bg-navy-800';
  const iconTone =
    card.severity === 'deny'
      ? 'text-danger-400'
      : card.severity === 'block'
        ? 'text-amber-400'
        : 'text-ink-2';
  return (
    <div className={clsx('rounded-aiq-lg border px-4 py-3', tone)}>
      <div className="flex items-start gap-2.5">
        {card.severity === 'info' ? (
          <Info className={clsx('mt-0.5 h-4 w-4 shrink-0', iconTone)} />
        ) : card.severity === 'deny' ? (
          <ShieldAlert className={clsx('mt-0.5 h-4 w-4 shrink-0', iconTone)} />
        ) : (
          <AlertTriangle className={clsx('mt-0.5 h-4 w-4 shrink-0', iconTone)} />
        )}
        <div className="min-w-0">
          <p className="text-sm leading-relaxed text-ink">{card.message}</p>
          {(card.guardrailId || card.layer) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {card.layer ? <LayerBadge layer={card.layer} /> : null}
              {card.guardrailId ? (
                <IdChip tone={card.severity === 'deny' ? 'red' : 'amber'}>
                  {card.guardrailId}
                </IdChip>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ReceiptUpload({
  card,
  onSend,
  resolved,
  onResolve,
}: A2UICardProps<ReceiptUploadCard>) {
  const uploaded = resolved === 'uploaded' || card.status !== 'awaiting';
  return (
    <div className={shell}>
      {card.status === 'awaiting' && !uploaded ? (
        <button
          type="button"
          onClick={() => {
            onResolve?.('uploaded');
            onSend?.({
              type: 'upload',
              componentId: card.id,
              fileLabel: 'receipt-maple-grove.jpg',
            });
          }}
          className="group flex w-full flex-col items-center gap-2 border-2 border-dashed border-navy-500 px-4 py-8 transition-colors hover:border-teal-500/60"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-navy-500 bg-navy-700 transition-colors group-hover:border-teal-500/60">
            <Camera className="h-5 w-5 text-ink-2 transition-colors group-hover:text-teal-300" />
          </span>
          <span className="text-sm font-medium text-ink">Snap a photo of the receipt</span>
          <span className="text-xs text-ink-3">The agent extracts the fields — you confirm two.</span>
        </button>
      ) : (
        <>
          <div className="flex items-center gap-2 border-b border-navy-600 bg-navy-850 px-4 py-2.5">
            <FileCheck2 className="h-4 w-4 text-teal-400" />
            <p className="font-mono text-xs text-ink-2">{card.fileLabel ?? 'receipt.jpg'}</p>
            <span
              className={clsx(
                'ml-auto rounded-aiq-sm border px-1.5 py-0.5 font-mono text-[10px] font-bold',
                card.status === 'submitted'
                  ? 'border-teal-500/50 bg-teal-500/10 text-teal-300'
                  : 'border-amber-500/50 bg-amber-500/10 text-amber-300',
              )}
            >
              {card.status === 'submitted' ? 'SUBMITTED' : 'EXTRACTED'}
            </span>
          </div>
          {card.extracted && card.extracted.length > 0 ? (
            <dl className="divide-y divide-navy-700">
              {card.extracted.map((f) => (
                <div key={f.field} className="flex items-center justify-between gap-3 px-4 py-2">
                  <dt className="text-xs text-ink-2">{f.field}</dt>
                  <dd className="flex items-center gap-2">
                    <span className="font-mono text-xs text-ink">{f.value}</span>
                    {f.needsConfirm ? (
                      <span className="rounded-full border border-amber-500/50 bg-amber-500/10 px-1.5 py-px font-mono text-[9px] uppercase tracking-wide text-amber-300">
                        confirm
                      </span>
                    ) : (
                      <Check className="h-3.5 w-3.5 text-teal-500" />
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </>
      )}
    </div>
  );
}
