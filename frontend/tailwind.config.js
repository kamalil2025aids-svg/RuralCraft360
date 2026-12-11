/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF6F0',
        sand: '#F2E9DC',
        parchment: '#E6D8C3',
        bark: '#3E2C1E',
        clay: '#8B5E3C',
        terracotta: '#B85D3B',
        forest: '#3D6B4B',
        sage: '#5F8564',
        moss: '#E5EFE7',
      },
    },
  },
  plugins: [],
};
