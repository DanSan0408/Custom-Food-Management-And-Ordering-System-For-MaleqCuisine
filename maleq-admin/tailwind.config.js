/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        ui: ['var(--ui)', 'Public Sans', 'system-ui', 'sans-serif'],
        serif: ['var(--serif)', 'Source Serif 4', 'Georgia', 'serif'],
        display: ['var(--serif)', 'Source Serif 4', 'Georgia', 'serif'],
        body: ['var(--ui)', 'Public Sans', 'system-ui', 'sans-serif'],
        sans: ['var(--ui)', 'Public Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: 'var(--ink)',
        text: 'var(--text)',
        muted: 'var(--muted)',
        rule: 'var(--rule)',
        ground: 'var(--ground)',
        card: 'var(--card)',
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          soft: 'var(--accent-soft)',
        },
        stage: {
          new: 'var(--new)',
          cook: 'var(--cook)',
          ready: 'var(--ready)',
          late: 'var(--late)',
        },
        brand: {
          primary: 'var(--accent)',
          'primary-hover': 'var(--accent-hover)',
          'primary-light': 'var(--accent-soft)',
          amber: 'var(--accent)',
          'amber-light': 'var(--accent-soft)',
          'amber-border': 'var(--rule)',
        },
      },
      borderRadius: {
        DEFAULT: 'var(--r)',
        sm: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
        '2xl': '14px',
      },
      boxShadow: {
        sm: '0 1px 2px rgba(20,17,15,.05)',
        md: '0 1px 2px rgba(20,17,15,.05), 0 10px 24px -14px rgba(20,17,15,.2)',
        card: '0 1px 2px rgba(20,17,15,.05), 0 10px 24px -14px rgba(20,17,15,.2)',
        lg: '0 18px 40px -12px rgba(0,0,0,.5)',
      },
      zIndex: {
        base: 'var(--z-base)',
        raised: 'var(--z-raised)',
        dropdown: 'var(--z-dropdown)',
        modal: 'var(--z-modal)',
        toast: 'var(--z-toast)',
        tooltip: 'var(--z-tooltip)',
      }
    },
  },
  plugins: [],
}
