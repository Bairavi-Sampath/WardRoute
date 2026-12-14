import type { Config } from 'tailwindcss';

const color = (token: string) => `rgb(var(--${token}) / <alpha-value>)`;

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          ink: color('text-primary'),
          navy: color('text-primary'),
          'navy-light': color('primary-hover'),
          panel: color('brand-panel'),
          'on-primary': color('text-on-primary'),
          'on-danger': color('text-on-danger'),
          pine: color('primary'),
          'pine-dark': color('primary-hover'),
          blue: color('primary'),
          'blue-hover': color('primary-hover'),
          teal: color('primary'),
          'teal-light': color('primary-soft'),
          mint: color('brand-accent'),
          clay: color('status-danger'),
          'clay-light': color('status-danger-bg'),
          sand: color('surface-subtle'),
        },
        surface: {
          DEFAULT: color('surface'),
          muted: color('background'),
          subtle: color('surface-subtle'),
          card: color('surface'),
        },
        status: {
          success: color('status-success'),
          'success-bg': color('status-success-bg'),
          warning: color('status-warning'),
          'warning-bg': color('status-warning-bg'),
          danger: color('status-danger'),
          'danger-bg': color('status-danger-bg'),
          'danger-hover': color('status-danger-hover'),
          info: color('primary'),
          'info-bg': color('primary-soft'),
        },
        route: color('route-line'),
        destination: color('destination-pin'),
        slate: {
          50: color('neutral-50'),
          100: color('neutral-100'),
          200: color('neutral-200'),
          300: color('neutral-300'),
          400: color('neutral-400'),
          500: color('neutral-500'),
          600: color('neutral-600'),
          700: color('neutral-700'),
          800: color('neutral-800'),
          900: color('neutral-900'),
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
        display: [
          'Inter',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'monospace',
        ],
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1.125rem',
        '3xl': '1.125rem',
      },
      boxShadow: {
        soft:
          '0 1px 2px rgb(var(--text-primary) / 0.05), 0 12px 32px -20px rgb(var(--brand-panel) / 0.24)',
        lift:
          '0 2px 4px rgb(var(--text-primary) / 0.06), 0 24px 60px -28px rgb(var(--brand-panel) / 0.32)',
        inset: 'inset 0 1px 0 rgb(255 255 255 / 0.55)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s ease-out both',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
