/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        navy: {
          950: '#040916',
          900: '#060d1f',
          850: '#0a142a',
          800: '#0e1b36',
          700: '#16274a',
          600: '#1f3664',
        },
        civic: {
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          cyan: '#06b6d4',
        },
      },
      boxShadow: {
        card: '0 8px 30px -12px rgba(2, 6, 23, 0.7)',
        glow: '0 0 24px -6px rgba(59, 130, 246, 0.35)',
      },
    },
  },
  plugins: [],
};
