/**
 * Canonical product strings & constants. FROZEN — see docs/DOMAIN.md.
 */

export const PRODUCT_NAME = 'Virtual Assistant';
export const PLATFORM_NAME = 'Agentic Platform';

export const DISCLAIMER =
  'Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. ' +
  'Not affiliated with any employer; contains no proprietary code or data.';

export const SUPPORT_LINE = '1-877-555-0110';

export const BLOCKED_INPUT_MESSAGE = `I can't help with that request. Please call ${SUPPORT_LINE}.`;

export const NORTH_STAR =
  'Make support invisible. Meet members where they are with a proactive, personalized concierge ' +
  'that anticipates needs, guides the next action, and resolves issues end-to-end.';

export const TAGLINE =
  "Benefits should never add to someone's worst day. Virtual Assistant makes sure they don't.";

export const PILLARS = [
  { name: 'Clarity', description: 'Members understand what happened and what to do next' },
  { name: 'Speed', description: 'Resolve in seconds, no hold queues or restarts' },
  { name: 'Trust', description: 'Accurate, consistent, secure in every interaction' },
] as const;

export const STATS = {
  deadline: '60-day deadlines easily missed',
  selfServePct: 68,
  avgForfeitureUsd: 422,
} as const;

export const SUCCESS_METRICS = {
  verifiedResolutionPct: 80,
  experienceScorePct: 90,
  timeToDoneSec: 120,
  containmentPct: 50,
} as const;

export const RELEASE_GATES = {
  toolSelectionPct: 95,
  parameterCorrectnessPct: 98,
  piiExposureMax: 0,
  auditCoveragePct: 100,
} as const;

export const GROUNDING_THRESHOLD = 0.95;
export const RELEVANCE_THRESHOLD = 0.85;

/** L5 PAN detector. */
export const PAN_REGEX = /\b(?:\d[ -]*?){13,19}\b/;

/** The only allowed way to render a card number. */
export const maskedPan = (last4: string): string => `••••${last4}`;

/** Optional live-mode model (mock ScriptedProvider is the default; nothing depends on this). */
export const LIVE_MODEL_ID = 'claude-sonnet-4-6';

export const TURN_LATENCY_CEILING_MS = 30_000;
export const RETRY_BUDGET_MAX = 2;
export const LOOP_BREAKER_REPEAT_LIMIT = 3;
export const COST_CAP_MULTIPLIER = 3;
export const SESSION_COST_BASELINE_USD = 0.04;
