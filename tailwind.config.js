/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: {
          900: '#0a0e1a',
          800: '#0f1729',
          700: '#1a2540',
          600: '#243352',
          500: '#2e4068',
        },
        deep: {
          900: '#0d1b3d',
          800: '#122654',
          700: '#1a3470',
          600: '#234a8f',
        },
        btc: {
          700: '#b85f00',
          600: '#e07d0a',
          500: '#f7931a',
          400: '#ffa733',
          300: '#ffbb55',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
