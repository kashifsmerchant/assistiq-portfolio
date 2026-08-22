/**
 * Virtual Assistant design tokens. One source of truth — the Tailwind preset, CSS
 * variables, Mermaid themes, PDF stylesheet, and pptx palette all derive
 * from these values. Never hardcode colors elsewhere.
 */

export const color = {
  navy: {
    950: '#060D18',
    900: '#0A1628', // canonical base background
    850: '#0D1B31',
    800: '#102138', // raised surface
    700: '#16294A', // overlay / hover
    600: '#1E3355', // borders
    500: '#2A4370',
    400: '#3F5A8C',
  },
  teal: {
    300: '#5EEAD4',
    400: '#2DD4BF',
    500: '#14B8A6', // canonical primary
    600: '#0D9488',
    700: '#0F766E',
  },
  amber: {
    300: '#FCD34D',
    400: '#FBBF24',
    500: '#F59E0B', // canonical accent
    600: '#D97706',
  },
  red: {
    400: '#F87171',
    500: '#EF4444',
    600: '#DC2626',
  },
  text: {
    primary: '#F1F5F9', // off-white
    secondary: '#94A3B8',
    muted: '#64748B',
    faint: '#475569',
  },
  light: {
    paper: '#FFFFFF',
    paperAlt: '#F5F7FA',
    ink: '#0A1628',
    inkSecondary: '#334155',
    inkMuted: '#64748B',
    border: '#D8DEE9',
  },
} as const;

/** Semantic colors for governance surfaces (dark theme). */
export const semantic = {
  allow: color.teal[400],
  deny: color.red[400],
  block: color.amber[400],
  logOnly: color.text.secondary,
  passed: color.text.faint,
  info: color.teal[300],
} as const;

export const font = {
  heading: "'Space Grotesk', 'Inter', system-ui, sans-serif",
  body: "'Inter', system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, 'SF Mono', monospace",
} as const;

export const fontSize = {
  xs: '0.75rem',
  sm: '0.8125rem',
  base: '0.9375rem',
  md: '1rem',
  lg: '1.125rem',
  xl: '1.25rem',
  '2xl': '1.5rem',
  '3xl': '1.875rem',
  '4xl': '2.375rem',
  '5xl': '3rem',
} as const;

export const radius = {
  sm: '6px',
  md: '10px',
  lg: '16px',
  xl: '24px',
  full: '9999px',
} as const;

export const shadow = {
  card: '0 1px 2px rgba(3, 8, 18, 0.5), 0 8px 24px rgba(3, 8, 18, 0.35)',
  overlay: '0 12px 48px rgba(3, 8, 18, 0.6)',
  glowTeal: '0 0 0 1px rgba(20, 184, 166, 0.35), 0 0 24px rgba(20, 184, 166, 0.15)',
  glowDeny: '0 0 0 1px rgba(239, 68, 68, 0.35), 0 0 24px rgba(239, 68, 68, 0.12)',
} as const;

/** pptxgenjs palette — hex WITHOUT the leading #. */
export const pptxPalette = {
  bg: '0A1628',
  bgDeep: '060D18',
  surface: '102138',
  surfaceAlt: '16294A',
  border: '1E3355',
  text: 'F1F5F9',
  textSecondary: '94A3B8',
  textMuted: '64748B',
  teal: '14B8A6',
  tealBright: '2DD4BF',
  amber: 'F59E0B',
  red: 'EF4444',
  white: 'FFFFFF',
} as const;

export const fontNames = {
  heading: 'Space Grotesk',
  body: 'Inter',
  mono: 'JetBrains Mono',
} as const;
