/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
        display: ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-plex-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        serif: ['var(--font-fraunces)', 'Georgia', 'Cambria', 'serif'],
      },
      colors: {
        bench: {
          aluminum: '#ECE8E1',
          paper: '#F7F4EE',
          graphite: '#1C1D21',
          obsidian: '#0E1014',
          recessed: '#171A21',
          orange: '#C84B0F',
          'orange-dark': '#D95B16',
          amber: '#F59E0B',
          cyan: '#38BDF8',
          pcb: '#0F5132',
        },
        'burnt-orange': {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#D95B16',
          600: '#C84B0F',
          700: '#9a3412',
          800: '#7c2d12',
          900: '#431407',
        },
      },
      boxShadow: {
        machined:
          '0 1px 0 rgba(255,255,255,0.75) inset, 0 -1px 0 rgba(28,29,33,0.12) inset, 0 10px 30px -12px rgba(28,29,33,0.16)',
        'machined-dark':
          '0 1px 0 rgba(255,255,255,0.07) inset, 0 -1px 0 rgba(0,0,0,0.65) inset, 0 14px 36px -12px rgba(0,0,0,0.65)',
        recessed:
          'inset 0 2px 5px rgba(28,29,33,0.14), 0 1px 0 rgba(255,255,255,0.7)',
        'recessed-dark':
          'inset 0 2px 7px rgba(0,0,0,0.75), 0 1px 0 rgba(255,255,255,0.05)',
      },
    },
  },
  plugins: [],
}
