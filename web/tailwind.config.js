/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // The monochrome accent (formerly hard "white") is driven by a CSS
        // variable so server owners can recolor it via settings.theme.accentColor.
        // Every text-white / bg-white / border-white/[x] utility follows this.
        white: 'rgb(var(--ox-accent-rgb, 255 255 255) / <alpha-value>)',
        ox: {
          bg: '#09090b',
          surface: '#0f0f11',
          card: '#141416',
          elevated: '#1a1a1d',
          hover: '#1f1f23',
          active: '#27272b',
          border: 'rgba(255,255,255,0.07)',
          'border-light': 'rgba(255,255,255,0.12)',
          dim: '#3f3f46',
          muted: '#71717a',
          subtle: '#a1a1aa',
          text: '#d4d4d8',
          bright: '#fafafa',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Inter', 'monospace'],
      },
      borderRadius: {
        ox: '10px',
        'ox-lg': '14px',
        'ox-sm': '6px',
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        'slide-up': 'slide-up 240ms cubic-bezier(0.16,1,0.3,1)',
        'scale-in': 'scale-in 180ms cubic-bezier(0.16,1,0.3,1)',
      },
      keyframes: {
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'slide-up': {
          from: { opacity: 0, transform: 'translateY(8px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: 0, transform: 'scale(0.97)' },
          to: { opacity: 1, transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
};
