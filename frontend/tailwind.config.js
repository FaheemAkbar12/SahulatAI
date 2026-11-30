/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        emeraldCivic: {
          50: '#ecfdf5',
          600: '#059669',
          800: '#065f46',
          900: '#064e3b',
        },
        civicBlue: {
          50: '#eff6ff',
          700: '#1d4ed8',
          900: '#0f2942',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        urdu: ['"Noto Nastaliq Urdu"', '"Noto Sans Arabic"', 'serif'],
        sindhi: ['"Noto Sans Arabic"', '"Noto Nastaliq Urdu"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
