/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        brand: {
          red: '#C00000',
          orange: '#F26A2A',
          cream: '#FAF8F5',
        },
      },
    },
  },
  plugins: [],
};
