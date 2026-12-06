/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#09090B',
        panel: '#111113',
        raised: '#18181B',
        line: '#27272A',
        'line-soft': '#1F1F23',
        muted: '#A1A1AA',
        dim: '#71717A',
        ink: '#FAFAFA',
        amber: '#FBBF24',
        emerald: '#34D399',
        cyan: '#22D3EE',
        violet: '#A78BFA',
        blue: '#60A5FA',
        rose: '#FB7185',
      },
      fontFamily: {
        sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        panel: '0 24px 64px -24px rgba(0,0,0,0.8)',
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 24px -12px rgba(0,0,0,0.6)',
        glow: '0 0 0 1px rgba(251,191,36,0.35), 0 0 32px -8px rgba(251,191,36,0.25)',
      },
      keyframes: {
        dash: {
          to: { strokeDashoffset: '-24' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.35)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        ticker: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        'scan-line': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(600%)' },
        },
      },
      animation: {
        dash: 'dash 0.9s linear infinite',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
        float: 'float 6s ease-in-out infinite',
        ticker: 'ticker 28s linear infinite',
        'scan-line': 'scan-line 5s linear infinite',
      },
    },
  },
  plugins: [],
}
