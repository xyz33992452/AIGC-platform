import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        runway: {
          black: '#000000',
          deep: '#030303',
          surface: '#1a1a1a',
          border: '#27272a',
          white: '#ffffff',
          near: '#fefefe',
          cloud: '#e9ecf2',
          charcoal: '#404040',
          slate: '#767d88',
          mid: '#7d848e',
          muted: '#a7a7a7',
          silver: '#c9ccd1',
          light: '#d0d4d4',
          footer: '#999999',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'display': ['3rem', { lineHeight: '1.0', letterSpacing: '-0.03em', fontWeight: '400' }],
        'heading': ['2.5rem', { lineHeight: '1.05', letterSpacing: '-0.025em', fontWeight: '400' }],
        'sub': ['2.25rem', { lineHeight: '1.0', letterSpacing: '-0.02em', fontWeight: '400' }],
        'card-title': ['1.5rem', { lineHeight: '1.0', fontWeight: '400' }],
        'feature': ['1.25rem', { lineHeight: '1.0', fontWeight: '400' }],
      },
      borderRadius: {
        'sharp': '4px',
        'subtle': '6px',
        'comfort': '8px',
        'generous': '16px',
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
    },
  },
  plugins: [],
};

export default config;
