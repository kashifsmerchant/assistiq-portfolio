/** Formatting helpers shared across governance/trace/eval surfaces. */

export const fmtUsd = (v: number, digits = 4): string => `$${v.toFixed(digits)}`;

export const fmtMs = (v: number): string => `${Math.round(v)} ms`;

export const fmtPct = (v: number, digits = 0): string => `${(v * 100).toFixed(digits)}%`;

export const fmtTime = (iso: string): string => {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

export const fmtDate = (iso: string): string => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

/** Compact, display-safe rendering of a trace param value. */
export const fmtParam = (v: unknown): string => {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (v === null || v === undefined) return '—';
  return JSON.stringify(v);
};
