/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/**/*.{js,ts,jsx,tsx,html}'],
  theme: {
    extend: {
      colors: {
        base: '#0f172a',
        surface: '#1e293b',
        elevated: '#334155',
        border: '#475569',
        default: '#475569',
        primary: {
          DEFAULT: '#10b981',
          hover: '#059669',
          ring: 'rgba(16, 185, 129, 0.4)',
        },
        danger: {
          DEFAULT: '#ef4444',
          hover: '#dc2626',
          ring: 'rgba(239, 68, 68, 0.4)',
        },
        warning: {
          DEFAULT: '#f59e0b',
          hover: '#d97706',
          ring: 'rgba(245, 158, 11, 0.4)',
        },
        success: {
          DEFAULT: '#10b981',
          hover: '#059669',
        },
        neutral: {
          text: '#e2e8f0',
          muted: '#94a3b8',
          caption: '#64748b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'monospace'],
      },
      fontSize: {
        heading: ['1.125rem', { lineHeight: '1.5', fontWeight: '600' }],
        'heading-lg': ['1.5rem', { lineHeight: '1.4', fontWeight: '600' }],
        body: ['0.875rem', { lineHeight: '1.5' }],
        caption: ['0.75rem', { lineHeight: '1.4' }],
        code: ['0.8125rem', { lineHeight: '1.5', fontFamily: 'ui-monospace' }],
      },
      borderRadius: {
        panel: '0.5rem',
        input: '0.375rem',
      },
      boxShadow: {
        panel: '0 1px 3px 0 rgb(0 0 0 / 0.15)',
      },
      transitionDuration: {
        DEFAULT: '150ms',
      },
      ringOffsetColor: {
        base: '#0f172a',
      },
    },
  },
  plugins: [],
};
