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
        // Readable foreground that sits ON an accent fill (primary buttons,
        // badges). Black for light accents, white for dark — computed at runtime.
        'accent-fg': 'rgb(var(--ox-accent-fg, 9 9 11) / <alpha-value>)',
        ox: {
          bg: '#09090b',
          surface: '#0e0e11',
          card: '#141417',
          elevated: '#1a1a1e',
          hover: '#1f1f24',
          active: '#27272d',
          // Borders are a faint wash of the accent.
          border: 'rgb(var(--ox-accent-rgb, 255 255 255) / 0.07)',
          'border-light': 'rgb(var(--ox-accent-rgb, 255 255 255) / 0.12)',
          'border-bright': 'rgb(var(--ox-accent-rgb, 255 255 255) / 0.18)',
          // Brightened gray scale — legible on the near-black background.
          dim: '#85858f',
          muted: '#a9a9b3',
          subtle: '#cbcbd3',
          text: '#ececf0',
          // "bright" = the accent itself (headings / key labels theme with it).
          bright: 'rgb(var(--ox-accent-rgb, 255 255 255) / <alpha-value>)',
          accent: 'rgb(var(--ox-accent-rgb, 255 255 255) / <alpha-value>)',
          'accent-dim': 'rgb(var(--ox-accent-rgb, 255 255 255) / 0.08)',
          'accent-glow': 'rgb(var(--ox-accent-rgb, 255 255 255) / 0.22)',
          danger: '#f87171',
          'danger-dim': 'rgba(248,113,113,0.14)',
          'danger-glow': 'rgba(248,113,113,0.30)',
          success: '#4ade80',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        ox: '10px',
        'ox-lg': '14px',
        'ox-sm': '6px',
      },
      boxShadow: {
        panel:        '0 40px 80px -20px rgba(0,0,0,0.90), 0 0 0 1px rgb(var(--ox-accent-rgb,255 255 255) / 0.07), inset 0 1px 0 rgb(var(--ox-accent-rgb,255 255 255) / 0.05)',
        modal:        '0 30px 60px -12px rgba(0,0,0,0.85), 0 0 0 1px rgb(var(--ox-accent-rgb,255 255 255) / 0.10), inset 0 1px 0 rgb(var(--ox-accent-rgb,255 255 255) / 0.05)',
        card:         '0 1px 0 rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.025)',
        'card-hover': '0 14px 30px -16px rgba(0,0,0,0.70), 0 0 0 1px rgb(var(--ox-accent-rgb,255 255 255) / 0.16), inset 0 1px 0 rgba(255,255,255,0.05)',
        'glow-accent':'0 0 28px -2px rgb(var(--ox-accent-rgb,255 255 255) / 0.30), 0 0 0 1px rgb(var(--ox-accent-rgb,255 255 255) / 0.22)',
        'glow-danger':'0 0 32px -2px rgba(248,113,113,0.35)',
        'inset-light':'inset 0 1px 0 rgba(255,255,255,0.05)',
      },
      backgroundImage: {
        'gradient-panel': 'linear-gradient(135deg, #14141a 0%, #0d0d10 100%)',
        'gradient-accent': 'linear-gradient(135deg, rgb(var(--ox-accent-rgb,255 255 255)) 0%, rgb(var(--ox-accent-rgb,255 255 255) / 0.82) 100%)',
        'gradient-active': 'linear-gradient(90deg, rgb(var(--ox-accent-rgb,255 255 255) / 0.10) 0%, rgb(var(--ox-accent-rgb,255 255 255) / 0.02) 100%)',
        'gradient-card-hover': 'linear-gradient(135deg, #1c1c22 0%, #15151a 100%)',
      },
      keyframes: {
        'fade-in':    { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up':   { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'scale-in':   { from: { opacity: '0', transform: 'scale(0.94)' }, to: { opacity: '1', transform: 'scale(1)' } },
        'glow-pulse': { '0%, 100%': { opacity: '0.45' }, '50%': { opacity: '0.9' } },
        'sweep':      { '0%': { transform: 'translateX(-120%)', opacity: '0.0' }, '40%': { opacity: '0.30' }, '100%': { transform: 'translateX(120%)', opacity: '0.0' } },
        'float':      { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-4px)' } },
      },
      animation: {
        'fade-in':   'fade-in 0.18s ease-out',
        'slide-up':  'slide-up 0.30s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in':  'scale-in 0.26s cubic-bezier(0.16, 1, 0.3, 1)',
        'glow-pulse':'glow-pulse 2.4s ease-in-out infinite',
        'float':     'float 3s ease-in-out infinite',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};
