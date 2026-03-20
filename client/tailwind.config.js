/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          900: '#0f172a',
          800: '#1e293b',
          700: '#334155',
          600: '#475569',
          500: '#64748b',
          400: '#94a3b8',
          300: '#cbd5e1',
        },
        galaxy: {
          space: '#0a0a12',
          surface: '#15152a',
          surface2: 'rgba(21,21,42,0.72)',
          cyan: '#00ffff',
          magenta: '#ff00ff',
          ink: '#cbd5e1',
          muted: 'rgba(203,213,225,0.72)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      animation: {
        spin: 'spin 1s linear infinite',
        'nebula-drift': 'nebulaDrift 18s ease-in-out infinite',
        'warp-border': 'warpBorder 600ms ease-out both',
        'ripple-glow': 'rippleGlow 600ms ease-out both',
        'accretion-spin': 'accretionSpin 900ms linear infinite',
      },
      boxShadow: {
        'glow-blue': '0 0 20px rgba(59, 130, 246, 0.3)',
        'glow-green': '0 0 20px rgba(16, 185, 129, 0.3)',
        'glow-red': '0 0 20px rgba(239, 68, 68, 0.3)',
        'neon-cyan': '0 0 24px rgba(0, 255, 255, 0.18)',
        'neon-magenta': '0 0 24px rgba(255, 0, 255, 0.16)',
        glass: '0 8px 30px rgba(0,0,0,0.35)',
      },
      keyframes: {
        nebulaDrift: {
          '0%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(-2%, -1%, 0) scale(1.02)' },
          '100%': { transform: 'translate3d(0,0,0) scale(1)' },
        },
        warpBorder: {
          '0%': { opacity: 0, transform: 'translate3d(0, 8px, 0)', filter: 'blur(2px)' },
          '100%': { opacity: 1, transform: 'translate3d(0,0,0)', filter: 'blur(0px)' },
        },
        rippleGlow: {
          '0%': { opacity: 0, transform: 'translate3d(-20%,0,0) scaleX(0.85)' },
          '20%': { opacity: 1 },
          '100%': { opacity: 0, transform: 'translate3d(120%,0,0) scaleX(1.2)' },
        },
        accretionSpin: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
    },
  },
  plugins: [],
};
