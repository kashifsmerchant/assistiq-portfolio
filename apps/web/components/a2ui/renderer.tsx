'use client';

import type { A2UIComponent, UserTurnInput } from '@virtual-assistant/contracts';
import {
  AgentMarkdown,
  CardManagement,
  ClaimStatus,
  ConfirmationDialog,
  DeadlineCountdown,
  EscalationCTA,
  FormReview,
  GroundedAnswer,
  GuardrailNotice,
  LifeEventChecklist,
  ReceiptUpload,
} from './cards';

export interface A2UIRendererProps {
  component: A2UIComponent;
  onSend?: (input: UserTurnInput) => void;
  resolved?: string;
  onResolve?: (outcome: 'confirmed' | 'cancelled' | 'submitted' | 'uploaded') => void;
}

/** Exhaustive dispatcher over the A2UI union — every kind renders with real polish. */
export function A2UIRenderer({ component, onSend, resolved, onResolve }: A2UIRendererProps) {
  switch (component.kind) {
    case 'text':
      return <AgentMarkdown markdown={component.markdown} />;
    case 'life-event-checklist':
      return <LifeEventChecklist card={component} onSend={onSend} />;
    case 'countdown':
      return <DeadlineCountdown card={component} onSend={onSend} />;
    case 'form-review':
      return (
        <FormReview card={component} onSend={onSend} resolved={resolved} onResolve={onResolve} />
      );
    case 'confirmation':
      return (
        <ConfirmationDialog
          card={component}
          onSend={onSend}
          resolved={resolved}
          onResolve={onResolve}
        />
      );
    case 'card-management':
      return <CardManagement card={component} onSend={onSend} />;
    case 'claim-status':
      return <ClaimStatus card={component} onSend={onSend} />;
    case 'grounded-answer':
      return <GroundedAnswer card={component} onSend={onSend} />;
    case 'escalation':
      return <EscalationCTA card={component} onSend={onSend} />;
    case 'guardrail-notice':
      return <GuardrailNotice card={component} onSend={onSend} />;
    case 'receipt-upload':
      return (
        <ReceiptUpload card={component} onSend={onSend} resolved={resolved} onResolve={onResolve} />
      );
  }
}
