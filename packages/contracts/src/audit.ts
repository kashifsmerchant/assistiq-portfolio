import type { GuardrailId, ToolId } from './ids';

export type PolicyDecision = 'ALLOW' | 'DENY' | 'LOG_ONLY';

/**
 * Observability schema — EXACT field set from docs/DOMAIN.md §5.
 * Every engine tool call emits exactly one AuditEvent.
 * Forbidden in any field: full PAN, CVV, PIN, SSN, raw PII utterances.
 */
export interface AuditEvent {
  eventId: string;
  sessionId: string;
  userIdHash: string;
  /** Masked (`••••1234`) or null when the call is not card-scoped. */
  cardIdMasked: string | null;
  tool: ToolId;
  policyDecision: PolicyDecision;
  guardrailTriggers: GuardrailId[];
  latencyMs: number;
  costUsd: number;
  /** ISO-8601. */
  timestamp: string;
}

const AUDIT_FIELDS = [
  'eventId',
  'sessionId',
  'userIdHash',
  'cardIdMasked',
  'tool',
  'policyDecision',
  'guardrailTriggers',
  'latencyMs',
  'costUsd',
  'timestamp',
] as const;

const FORBIDDEN_LOG_PATTERNS: { name: string; re: RegExp }[] = [
  { name: 'PAN', re: /\b(?:\d[ -]*?){13,19}\b/ },
  { name: 'SSN', re: /\b\d{3}-\d{2}-\d{4}\b/ },
  { name: 'CVV', re: /\bcvv\s*[:=]?\s*\d{3,4}\b/i },
  { name: 'PIN', re: /\bpin\s*[:=]?\s*\d{4,6}\b/i },
];

/** Returns a list of problems; empty array = valid. Used by engine tests and the JSONL exporter. */
export function validateAuditEvent(e: unknown): string[] {
  const problems: string[] = [];
  if (typeof e !== 'object' || e === null) return ['event is not an object'];
  const ev = e as Record<string, unknown>;

  for (const f of AUDIT_FIELDS) {
    if (!(f in ev)) problems.push(`missing field: ${f}`);
  }
  for (const k of Object.keys(ev)) {
    if (!(AUDIT_FIELDS as readonly string[]).includes(k)) problems.push(`unexpected field: ${k}`);
  }
  if (typeof ev.eventId !== 'string' || ev.eventId.length === 0) problems.push('eventId must be a non-empty string');
  if (typeof ev.sessionId !== 'string' || ev.sessionId.length === 0) problems.push('sessionId must be a non-empty string');
  if (typeof ev.userIdHash !== 'string' || ev.userIdHash.length === 0) problems.push('userIdHash must be a non-empty string');
  if (ev.cardIdMasked !== null && typeof ev.cardIdMasked !== 'string') problems.push('cardIdMasked must be string or null');
  if (typeof ev.cardIdMasked === 'string' && !/^••••\d{4}$/.test(ev.cardIdMasked)) problems.push('cardIdMasked must match ••••1234');
  if (typeof ev.tool !== 'string' || !ev.tool.includes('___')) problems.push('tool must use target___tool convention');
  if (!['ALLOW', 'DENY', 'LOG_ONLY'].includes(ev.policyDecision as string)) problems.push('policyDecision must be ALLOW|DENY|LOG_ONLY');
  if (!Array.isArray(ev.guardrailTriggers)) problems.push('guardrailTriggers must be an array');
  if (typeof ev.latencyMs !== 'number' || ev.latencyMs < 0) problems.push('latencyMs must be a non-negative number');
  if (typeof ev.costUsd !== 'number' || ev.costUsd < 0) problems.push('costUsd must be a non-negative number');
  if (typeof ev.timestamp !== 'string' || Number.isNaN(Date.parse(ev.timestamp))) problems.push('timestamp must be ISO-8601');

  const serialized = JSON.stringify(ev);
  for (const { name, re } of FORBIDDEN_LOG_PATTERNS) {
    if (re.test(serialized)) problems.push(`forbidden PII pattern in event: ${name}`);
  }
  return problems;
}
