import type { Config } from 'tailwindcss'

const config: Config = {
  // hover: variants only apply on devices that can hover (no sticky hover on touch)
  future: { hoverOnlyWhenSupported: true },
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      // white/black follow the active theme (foreground / background)
      colors: { white: 'var(--fg)', black: 'var(--bg)' },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
        // legacy aliases used by the admin chat screen
        orbitron: ['var(--font-sans)'],
        'space-mono': ['var(--font-mono)'],
        syne: ['var(--font-sans)'],
      },
    },
  },
  plugins: [],
}

export default config
