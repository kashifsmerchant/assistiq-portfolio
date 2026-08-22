/** Virtual Assistant Tailwind preset — mirrors src/tokens.ts. Consume via `presets: [require('@virtual-assistant/design-tokens/tailwind-preset')]`. */
module.exports = {
  darkMode: ['class'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060D18',
          900: '#0A1628',
          850: '#0D1B31',
          800: '#102138',
          700: '#16294A',
          600: '#1E3355',
          500: '#2A4370',
          400: '#3F5A8C',
        },
        teal: {
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
        },
        amber: {
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
        },
        danger: {
          400: '#F87171',
          500: '#EF4444',
          600: '#DC2626',
        },
        ink: {
          DEFAULT: '#F1F5F9',
          2: '#94A3B8',
          3: '#64748B',
          4: '#475569',
        },
        allow: '#2DD4BF',
        deny: '#F87171',
        block: '#FBBF24',
        logonly: '#94A3B8',
      },
      fontFamily: {
        heading: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SF Mono', 'monospace'],
      },
      borderRadius: {
        'va-sm': '6px',
        'va-md': '10px',
        'va-lg': '16px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(3, 8, 18, 0.5), 0 8px 24px rgba(3, 8, 18, 0.35)',
        overlay: '0 12px 48px rgba(3, 8, 18, 0.6)',
        'glow-teal': '0 0 0 1px rgba(20, 184, 166, 0.35), 0 0 24px rgba(20, 184, 166, 0.15)',
        'glow-deny': '0 0 0 1px rgba(239, 68, 68, 0.35), 0 0 24px rgba(239, 68, 68, 0.12)',
      },
      keyframes: {
        'trace-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-deny': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(239, 68, 68, 0.35)' },
          '50%': { boxShadow: '0 0 0 6px rgba(239, 68, 68, 0)' },
        },
      },
      animation: {
        'trace-in': 'trace-in 240ms ease-out both',
        'pulse-deny': 'pulse-deny 1.6s ease-in-out 2',
      },
    },
  },
};
