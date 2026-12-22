/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: '#1e3a8a',
        teal: '#14b8a6',
        gold: '#f59e0b',
        light: '#f8fafc',
        gray: {
          100: '#f8fafc',
          200: '#e2e8f0',
          300: '#cbd5e1',
          600: '#475569',
          700: '#1e293b',
          800: '#0f172a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'sans-serif'],
      },
    },
  },
  plugins: [],
};