/**
 * Static manifests for artifact downloads and architecture diagrams.
 * Artifacts are built by `pnpm build:artifacts` (specs → docs/pdf, deck →
 * deck/dist, diagrams → docs/diagrams/rendered) and copied into
 * `public/artifacts` and `public/diagrams`.
 */

export interface ArtifactEntry {
  file: string;
  title: string;
  kind: 'PDF' | 'PPTX';
  description: string;
}

export const ARTIFACTS: ArtifactEntry[] = [
  {
    file: 'SPEC-VA-PRD-001.pdf',
    title: 'Product Specification',
    kind: 'PDF',
    description: 'North star, pillars, UX principles, scenarios, success metrics.',
  },
  {
    file: 'SPEC-VA-ARCH-001.pdf',
    title: 'Architecture Specification',
    kind: 'PDF',
    description: 'Virtual Assistant on Agentic Platform: four layers, MCP gateway, cognitive loop.',
  },
  {
    file: 'SPEC-VA-CARD-GR-001.pdf',
    title: 'Logical Guardrail Requirements',
    kind: 'PDF',
    description: 'The 26 guardrails for card lost/stolen → replacement.',
  },
  {
    file: 'SPEC-VA-CARD-AC-GR-001.pdf',
    title: 'Platform Enforcement Specification',
    kind: 'PDF',
    description: 'How each guardrail maps to L1–L7 enforcement on the platform.',
  },
  {
    file: 'RISK-VA-001.pdf',
    title: 'AI Risk Tier Assessment',
    kind: 'PDF',
    description: 'Risk Tiering 3.0 scoring and the tier-drives-controls register.',
  },
  {
    file: 'EVAL-VA-001.pdf',
    title: 'Evaluation Plan',
    kind: 'PDF',
    description: 'Golden set, release gates, experiment tracking, rollout plan.',
  },
  {
    file: 'Virtual-Assistant-Portfolio-Review.pptx',
    title: 'Portfolio Review Deck',
    kind: 'PPTX',
    description: '~20 slides: the product, the governance story, the evidence.',
  },
  {
    file: 'journey-onepager.pdf',
    title: 'Journey One-Pager',
    kind: 'PDF',
    description: 'Before/after divorce-scenario journey with emotion curve and the four real moments.',
  },
];

export interface DiagramEntry {
  /** Loads from /diagrams/<name>.dark.svg */
  name: string;
  title: string;
  caption: string;
  /** Hotspot notes — what to look at. */
  notes: string[];
}

export const DIAGRAMS: DiagramEntry[] = [
  {
    name: 'd3-1-agentic-platform-ecosystem',
    title: 'The Agentic Platform ecosystem — from skill to served agent',
    caption:
      'Skills are authored and published to the Skill Catalog, agents are composed, guardrailed, evaluated, and governance-gated, then served from the Agent + Model Registry into the runtime.',
    notes: [
      'Nothing reaches the runtime without passing the eval pipeline and the Model Governance review.',
      'The Agent + Model Registry is the single promotion point — the champion run is tagged for serving.',
    ],
  },
  {
    name: 'd3-2-virtual-assistant-architecture',
    title: 'Virtual Assistant on Agentic Platform — four-layer architecture',
    caption:
      'User Interface with A2UI → Orchestration running SENSE → PLAN → ACT → REFLECT → MCP sub-agents & memory → H&B APIs, framed by Agentic Platform services. Every tool call passes through the gateway.',
    notes: [
      'A2UI protocol: the agent returns typed UI components, not just text.',
      'Specialist agents (Claims, Account, Payments, Knowledge) each expose their own MCP server.',
      'The Agent Trace on /demo renders the SENSE → PLAN → ACT → REFLECT loop per turn.',
    ],
  },
  {
    name: 'd3-3-deployment',
    title: 'Deployment topology — every call crosses the gateway',
    caption:
      'Clients reach the Virtual Assistant service (agent runtime + memory sidecar); every tool call crosses the MCP Gateway’s identity (L2) and Cedar-style policy (L3) checks before any MCP server or domain API.',
    notes: [
      'Identity claims (JWT) become policy principal tags at the gateway (L2).',
      'The H&B APIs are mocked behind MCP-server-shaped adapters in this prototype.',
    ],
  },
  {
    name: 'd3-4-guardrail-defense-in-depth',
    title: 'Defense in depth — L1–L7',
    caption:
      'Seven enforcement layers from infrastructure isolation to full observability, with all 26 GR-CARD guardrails placed at the layers that enforce them.',
    notes: [
      'Deterministic layers backstop probabilistic ones — L3 policy is the real safety net for destructive actions (GR-CARD-020).',
      'L6 middleware fails closed: enrichment failure yields the most-restrictive flag.',
    ],
  },
  {
    name: 'd3-5-sequence-lost-card',
    title: 'Lost card — governed sequence, ALLOW and DENY',
    caption:
      'The ART-1 workflow end-to-end: the P-002 ALLOW path (disambiguation, consent, report, replacement, Apple Pay, audit events) and the P-005 velocity DENY path — both decided at the gateway, both fully audited.',
    notes: [
      'P-001…P-007 gate the report call at the gateway, pre-tool-call.',
      'Consent is persisted before the API call (GR-CARD-026); persist failure blocks.',
    ],
  },
  {
    name: 'd3-6-sequence-life-event',
    title: 'Life event — proactive sequence with confirmations',
    caption:
      'A divorce qualifying event triggers a proactive plan and A2UI checklist; every enrollment update requires an explicit P-107 confirmation, and REFLECT writes memory at the end.',
    notes: [
      'Start in context: Virtual Assistant opens the conversation with the plan already built.',
      'REFLECT writes agentic memory: preferences, episodic, semantic.',
    ],
  },
  {
    name: 'd3-7-eval-release-pipeline',
    title: 'Eval pipeline & release gates',
    caption:
      'The golden set feeds the eval runner, blocking release gates and Model Governance review, then shadow → canary (5%, mean-time-to-disable ≤ 5 min) → ramp (25% → 100%), with production traces feeding back into the golden set.',
    notes: [
      'Blocking gates: tool selection ≥ 95%, parameter correctness ≥ 98%, PII exposure = 0, audit coverage = 100%.',
      'P-007 (kill switch) ships disabled and is armed from the governance console.',
    ],
  },
  {
    name: 'd3-8-agent-lifecycle',
    title: 'Agent lifecycle on Agentic Platform — dev to operated-at-scale',
    caption:
      'Create repo → add artifacts → local dev/test → promote through dev and stage → eval → Model Governance gate → prod → operate at scale, with loop-backs for gate failures and re-assessment triggers.',
    notes: [
      'The governance gate sits between stage and prod — tier drives the required control stack (ART-1 → all 26 guardrails).',
      'Re-assessment triggers: autonomy change, new data class, scope expansion.',
    ],
  },
];
