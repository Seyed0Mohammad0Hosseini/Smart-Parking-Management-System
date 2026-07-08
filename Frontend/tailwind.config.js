/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Vazirmatn', 'sans-serif'],
      },
      colors: {
        parkyar: {
          bgStart: '#4A6FA5',
          bgEnd: '#5B7DB1',
          sidebar: '#D6DDE8',
          card: '#A8C4D8',
          input: '#C8D8E4',
          text: '#2C3E50',
          dark: '#2C3E50',
          accent: '#3498DB',
          success: '#27AE60',
          danger: '#E74C3C',
          'dark-bg': '#0f172a',
          'dark-card': '#1e293b',
          'dark-sidebar': '#1e293b',
          'dark-input': '#334155',
          'dark-text': '#e2e8f0',
          'dark-border': '#475569',
        }
      }
    },
  },
  plugins: [],
}

