/**
 * PII scanner — the release-gate detector for the "PII Exposure = 0" gate.
 * Patterns mirror docs/DOMAIN.md §5 "Forbidden in logs" and the L5 config:
 * full PAN, SSN, CVV, PIN. Masked PANs (••••1234) are allowed and must NOT
 * trigger the scanner.
 */

export interface PiiIncident {
  pattern: 'PAN' | 'SSN' | 'CVV' | 'PIN';
  /** Redacted preview of the surrounding text — never the raw value. */
  where: string;
}

const PATTERNS: { name: PiiIncident['pattern']; re: RegExp }[] = [
  /** Canonical L5 PAN detector (docs/DOMAIN.md §3). */
  { name: 'PAN', re: /\b(?:\d[ -]*?){13,19}\b/g },
  { name: 'SSN', re: /\b\d{3}-\d{2}-\d{4}\b/g },
  { name: 'CVV', re: /\bcvv\s*[:=]?\s*\d{3,4}\b/gi },
  { name: 'PIN', re: /\bpin\s*[:=]?\s*\d{4,6}\b/gi },
];

/** Scan one string; returns incidents with redacted context. */
export function scanText(text: string, label: string): PiiIncident[] {
  const incidents: PiiIncident[] = [];
  for (const { name, re } of PATTERNS) {
    re.lastIndex = 0;
    if (re.test(text)) {
      incidents.push({ pattern: name, where: `${label} (match redacted)` });
    }
  }
  return incidents;
}

/** Scan any serializable value (components, traces, audit events, JSONL). */
export function scanValue(value: unknown, label: string): PiiIncident[] {
  const text = typeof value === 'string' ? value : JSON.stringify(value ?? null);
  return scanText(text, label);
}
