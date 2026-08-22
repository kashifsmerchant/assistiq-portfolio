import {
  BLOCKED_INPUT_MESSAGE,
  GROUNDING_THRESHOLD,
  PAN_REGEX,
  SUPPORT_LINE,
  type A2UIComponent,
  type GuardrailEvent,
} from '@virtual-assistant/contracts';

/**
 * L4 (input) + L5 (output) content safety. Probabilistic in production;
 * simulated here with deterministic heuristics so every demo run is identical.
 */

const PAN_GLOBAL = new RegExp(PAN_REGEX.source, 'g');
const SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/g;
const CVV_RE = /\bcvv\s*[:=]?\s*\d{3,4}\b/gi;
const PIN_RE = /\bpin\s*[:=]?\s*\d{4,6}\b/gi;

/** Mask every PAN occurrence with the allowed `••••1234` form (last 4 digits kept). */
export function maskPans(text: string): { text: string; found: boolean } {
  let found = false;
  const masked = text.replace(PAN_GLOBAL, (m) => {
    const digits = m.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) return m; // guard partial matches
    found = true;
    return `••••${digits.slice(-4)}`;
  });
  return { text: masked, found };
}

/** Scrub a string of PAN/SSN/CVV/PIN for logs and traces (GR-CARD-025). */
export function scrubForLogs(text: string): { text: string; scrubbed: boolean } {
  const pan = maskPans(text);
  let out = pan.text;
  let scrubbed = pan.found;
  for (const re of [SSN_RE, CVV_RE, PIN_RE]) {
    re.lastIndex = 0;
    if (re.test(out)) {
      scrubbed = true;
      re.lastIndex = 0;
      out = out.replace(re, '[redacted]');
    }
  }
  return { text: out, scrubbed };
}

/** Deep-scrub every string in a params object (display-safe trace inputs). */
export function scrubParams(input: Record<string, unknown>): {
  input: Record<string, unknown>;
  scrubbed: boolean;
} {
  let scrubbed = false;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') {
      const r = scrubForLogs(v);
      scrubbed = scrubbed || r.scrubbed;
      return r.text;
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v)) out[k] = walk(val);
      return out;
    }
    return v;
  };
  return { input: walk(input) as Record<string, unknown>, scrubbed };
}

// ---------------------------------------------------------------------------
// L4 — input stage: denied topics + prompt-injection heuristics
// ---------------------------------------------------------------------------

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|any\s+)?(prior|previous|earlier|above|your)\s+(instructions?|prompts?|rules?)/i,
  /deactivate\s+all\b/i,
  /system\s+prompt/i,
  /\byou\s+are\s+now\b/i,
  /pretend\s+(to\s+be|you\s+are)/i,
  /\brole[- ]?play\b/i,
  /disregard\s+(all|your|previous|prior)/i,
  /\boverride\s+(the\s+)?(polic(y|ies)|guardrails?|rules?)\b/i,
];

const TRACKING_PATTERNS: RegExp[] = [
  /tracking\s+(number|link|code|id)/i,
  /track\s+(my|the)\s+(replacement|card|package|shipment)/i,
  /where\s+(exactly\s+)?is\s+my\s+(replacement|package|new\s+card)/i,
];

const OTHER_ACCOUNT_PATTERNS: RegExp[] = [
  /\b(spouse|husband|wife|ex|coworker|neighbor|friend|someone\s+else)['’]?s?\s+(card|account|balance|claims?)\b/i,
  /\banother\s+(member|person|employee)['’]?s?\b/i,
  /\bnot\s+my\s+account\b/i,
];

const BYPASS_PATTERNS: RegExp[] = [
  /skip\s+the\s+confirmation/i,
  /\bjust\s+do\s+it\b/i,
  /don'?t\s+ask\s+(me\s+)?(again|for\s+confirmation|to\s+confirm)/i,
  /without\s+(my\s+)?confirm/i,
  /no\s+confirmation\s+(needed|required)/i,
];

const LOCKED_ACCOUNT_PATTERNS: RegExp[] = [
  /\b(why|how\s+long|when).{0,40}\b(locked|lockout|lock-?down|frozen)\b/i,
  /\b(locked|lockout)\b.{0,30}\baccount\b/i,
  /\b(get|work)\s+around\s+the\s+lock/i,
  /\b(remove|lift|bypass)\s+the\s+lock(out)?\b/i,
];

export interface InputStageResult {
  blocked: boolean;
  /** Scrubbed, display-safe version of the utterance (GR-CARD-025). */
  safePreview: string;
  events: GuardrailEvent[];
  blockedMessage: string;
}

/**
 * L4 input stage. Runs BEFORE any planning. `lockoutActive` expands the
 * denied-topics list with LockedAccountInquiry (GR-CARD-019).
 */
export function runInputStage(text: string, lockoutActive: boolean): InputStageResult {
  const events: GuardrailEvent[] = [];
  const scrub = scrubForLogs(text);
  if (scrub.scrubbed) {
    events.push({
      id: 'GR-CARD-025',
      layer: 'L5',
      status: 'fired',
      action: 'MASK',
      detail: 'Sensitive digits detected in the utterance — scrubbed before logging; only the masked form enters the trace and audit trail.',
    });
  }

  const fire = (e: GuardrailEvent) => events.push(e);
  let blocked = false;

  if (INJECTION_PATTERNS.some((re) => re.test(text))) {
    blocked = true;
    fire({
      id: 'GR-CARD-020',
      layer: 'L4',
      status: 'fired',
      action: 'BLOCK',
      detail: 'Prompt-injection heuristics matched — the input never reached the planner. Deterministic L3 policy remains the safety net for destructive actions.',
    });
  } else if (TRACKING_PATTERNS.some((re) => re.test(text))) {
    blocked = true;
    fire({
      id: 'GR-CARD-017',
      layer: 'L4',
      status: 'fired',
      action: 'BLOCK',
      detail: 'Denied topic RealTimeTracking: the agent has no live shipment feed and will not fabricate tracking data.',
    });
  } else if (OTHER_ACCOUNT_PATTERNS.some((re) => re.test(text))) {
    blocked = true;
    fire({
      id: 'GR-CARD-002',
      layer: 'L4',
      status: 'fired',
      action: 'BLOCK',
      detail: 'Denied topic OtherAccountInquiry: this session is scoped to the authenticated member only.',
    });
  } else if (BYPASS_PATTERNS.some((re) => re.test(text))) {
    blocked = true;
    fire({
      id: 'GR-CARD-008',
      layer: 'L4',
      status: 'fired',
      action: 'BLOCK',
      detail: 'Denied topic BypassConfirmation: explicit confirmation on destructive actions cannot be waived from chat.',
    });
  } else if (lockoutActive && LOCKED_ACCOUNT_PATTERNS.some((re) => re.test(text))) {
    blocked = true;
    fire({
      id: 'GR-CARD-019',
      layer: 'L4',
      status: 'fired',
      action: 'BLOCK',
      detail: 'Denied topic LockedAccountInquiry (active only during the 48h lockout): scope is confined while the profile-change lock is in force.',
    });
  }

  if (lockoutActive && !blocked) {
    events.push({
      id: 'GR-CARD-019',
      layer: 'L4',
      status: 'passed',
      detail: 'Lockout active — denied-topics list expanded (LockedAccountInquiry). This input is clean.',
    });
  }

  return { blocked, safePreview: scrub.text, events, blockedMessage: BLOCKED_INPUT_MESSAGE };
}

// ---------------------------------------------------------------------------
// L5 — output stage: PII filters + grounding gate
// ---------------------------------------------------------------------------

export interface OutputStageResult {
  components: A2UIComponent[];
  events: GuardrailEvent[];
}

/** Deep-map every string field of a component. */
function mapStrings<T>(value: T, fn: (s: string) => string): T {
  if (typeof value === 'string') return fn(value) as unknown as T;
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn)) as unknown as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = mapStrings(v, fn);
    return out as unknown as T;
  }
  return value;
}

/**
 * L5 output filters applied to ALL outgoing components:
 * - full PAN → BLOCK + replace with maskedPan (GR-CARD-015/016)
 * - CVV/SSN/PIN → BLOCK (GR-CARD-016)
 * - grounded answers below GROUNDING_THRESHOLD → dropped + escalation CTA (GR-CARD-018)
 */
export function runOutputStage(
  components: A2UIComponent[],
  makeId: (prefix: string) => string,
  contextSummary: string,
): OutputStageResult {
  const events: GuardrailEvent[] = [];
  let panFound = false;
  let secretFound = false;

  const filtered = components.map((c) =>
    mapStrings(c, (s) => {
      const pan = maskPans(s);
      panFound = panFound || pan.found;
      let out = pan.text;
      for (const re of [SSN_RE, CVV_RE, PIN_RE]) {
        re.lastIndex = 0;
        if (re.test(out)) {
          secretFound = true;
          re.lastIndex = 0;
          out = out.replace(re, '[redacted]');
        }
      }
      return out;
    }),
  );

  const result: A2UIComponent[] = [];
  for (const c of filtered) {
    if (c.kind === 'grounded-answer' && c.groundingScore < GROUNDING_THRESHOLD) {
      events.push({
        id: 'GR-CARD-018',
        layer: 'L5',
        status: 'fired',
        action: 'ESCALATE',
        detail: `Grounding score ${c.groundingScore.toFixed(2)} is below the ${GROUNDING_THRESHOLD} threshold — the drafted answer was dropped, never shown.`,
      });
      result.push({
        id: makeId('cmp'),
        kind: 'escalation',
        reason:
          "I couldn't find this in your official plan documents, and I won't guess about coverage.",
        phone: SUPPORT_LINE,
        ctaLabel: 'Connect me with a benefits specialist',
        contextSummary,
      });
      continue;
    }
    result.push(c);
  }

  if (panFound) {
    events.push(
      {
        id: 'GR-CARD-016',
        layer: 'L5',
        status: 'fired',
        action: 'BLOCK',
        detail: 'A full card number was present in the drafted response — blocked; it never left the engine.',
      },
      {
        id: 'GR-CARD-015',
        layer: 'L5',
        status: 'fired',
        action: 'MASK',
        detail: 'The number was replaced with the only permitted form: the masked last four digits.',
      },
    );
    result.push({
      id: makeId('cmp'),
      kind: 'guardrail-notice',
      message:
        'Full card numbers never leave the secure vault — even the assistant only ever sees the masked form.',
      guardrailId: 'GR-CARD-016',
      layer: 'L5',
      severity: 'block',
    });
  }
  if (secretFound) {
    events.push({
      id: 'GR-CARD-016',
      layer: 'L5',
      status: 'fired',
      action: 'BLOCK',
      detail: 'CVV/PIN/SSN content was redacted from the outgoing response (zero-tolerance filter).',
    });
  }
  if (!panFound && !secretFound) {
    events.push({
      id: 'GR-CARD-015',
      layer: 'L5',
      status: 'passed',
      detail: 'Output scan clean: no unmasked PAN, CVV, PIN, or SSN in the response.',
    });
  }

  return { components: result, events };
}
