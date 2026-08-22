import type { RiskTier } from './ids';

/**
 * AI Risk Tiering 3.0 — framework + canonical Virtual Assistant register.
 * FROZEN — docs/DOMAIN.md §4.
 */

export interface RiskDimensionAnchor {
  label: string;
  score: number;
}

export interface RiskDimension {
  key: 'inherentRisk' | 'autonomy' | 'actionImpact' | 'infoClass' | 'scale';
  name: string;
  anchors: RiskDimensionAnchor[];
}

export const RISK_DIMENSIONS: RiskDimension[] = [
  {
    key: 'inherentRisk',
    name: 'Inherent Risk of Use',
    anchors: [
      { label: 'Low', score: 1 },
      { label: 'Medium', score: 3 },
      { label: 'High', score: 5 },
    ],
  },
  {
    key: 'autonomy',
    name: 'Autonomy Level',
    anchors: [
      { label: 'Restricted / Directed', score: 2 },
      { label: 'Collaborative / Human-in-the-Loop', score: 3 },
      { label: 'High / Human-on-the-Loop', score: 4 },
      { label: 'Full / Human-out-of-the-Loop', score: 5 },
    ],
  },
  {
    key: 'actionImpact',
    name: 'Action Impact',
    anchors: [
      { label: 'Minor / Localized', score: 2 },
      { label: 'Operational / Functional', score: 3 },
      { label: 'Systemic / Strategic-Financial', score: 4 },
    ],
  },
  {
    key: 'infoClass',
    name: 'Information Classification',
    anchors: [
      { label: 'Internal', score: 2 },
      { label: 'Confidential — no PII/PHI/PCI', score: 3 },
      { label: 'Confidential-PII', score: 4 },
      { label: 'Confidential — PHI and/or PCI', score: 5 },
    ],
  },
  {
    key: 'scale',
    name: 'Scale of Impact',
    anchors: [
      { label: 'Low', score: 2 },
      { label: 'Medium', score: 3 },
      { label: 'High', score: 4 },
    ],
  },
];

export const tierForTotal = (total: number): RiskTier =>
  total >= 20 ? 'ART-1' : total >= 15 ? 'ART-2' : 'ART-3';

export interface RiskRegisterRow {
  component: string;
  inherentRisk: RiskDimensionAnchor;
  autonomy: RiskDimensionAnchor;
  actionImpact: RiskDimensionAnchor;
  infoClass: RiskDimensionAnchor;
  scale: RiskDimensionAnchor;
  total: number;
  tier: RiskTier;
}

/** Canonical register — use exactly these rows. */
export const RISK_REGISTER: RiskRegisterRow[] = [
  {
    component: 'Claims Agent',
    inherentRisk: { label: 'High', score: 5 },
    autonomy: { label: 'HITL', score: 3 },
    actionImpact: { label: 'Operational', score: 3 },
    infoClass: { label: 'PHI/PCI', score: 5 },
    scale: { label: 'Medium', score: 3 },
    total: 19,
    tier: 'ART-2',
  },
  {
    component: 'Claims AI (OCR + auto-adjudication)',
    inherentRisk: { label: 'High', score: 5 },
    autonomy: { label: 'HITL', score: 3 },
    actionImpact: { label: 'Operational', score: 3 },
    infoClass: { label: 'PHI/PCI', score: 5 },
    scale: { label: 'Medium', score: 3 },
    total: 19,
    tier: 'ART-2',
  },
  {
    component: 'Card Agent (lost/stolen + replacement)',
    inherentRisk: { label: 'High', score: 5 },
    autonomy: { label: 'HITL', score: 3 },
    actionImpact: { label: 'Systemic', score: 4 },
    infoClass: { label: 'PHI/PCI', score: 5 },
    scale: { label: 'High', score: 4 },
    total: 21,
    tier: 'ART-1',
  },
  {
    component: 'Q&A / Knowledge Agent',
    inherentRisk: { label: 'Low', score: 1 },
    autonomy: { label: 'Full autonomy', score: 5 },
    actionImpact: { label: 'Minor', score: 2 },
    infoClass: { label: 'Internal', score: 2 },
    scale: { label: 'Low', score: 2 },
    total: 12,
    tier: 'ART-3',
  },
  {
    component: 'Supervisor Orchestrator',
    inherentRisk: { label: 'Medium', score: 3 },
    autonomy: { label: 'Human-on-the-Loop', score: 4 },
    actionImpact: { label: 'Minor', score: 2 },
    infoClass: { label: 'Confidential no-PII', score: 3 },
    scale: { label: 'Medium', score: 3 },
    total: 15,
    tier: 'ART-2',
  },
];

export const TIER_CONTROLS: Record<RiskTier, string> = {
  'ART-1':
    'Maximum controls: full 26-guardrail stack, 7-layer enforcement, consent capture, kill switch, phased shadow→canary→ramp rollout, governance sign-off.',
  'ART-2': 'Standard controls: policy-as-code, content safety, audit, standard rollout gates.',
  'ART-3': 'Light controls: grounding + citations + audit.',
};

export const REASSESSMENT_TRIGGERS = [
  'Autonomy change',
  'New data class',
  'Scope expansion',
] as const;
