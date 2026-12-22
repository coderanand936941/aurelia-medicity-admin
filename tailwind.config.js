/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef8f7',
          100: '#d5efec',
          200: '#aedfda',
          300: '#7ac7c0',
          400: '#49a8a0',
          500: '#2b8b84',
          600: '#1c6f6a',
          700: '#165855',
          800: '#0b4f4a',
          900: '#0f2933',
          950: '#081920',
        },
        ivory: '#fafbf9',
        sand: '#f2f4ef',
        gold: {
          400: '#d9a441',
          500: '#c08a24',
          600: '#9e6f18',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgba(15, 41, 51, 0.08)',
        elevated: '0 24px 60px -20px rgba(11, 79, 74, 0.16)',
        glow: '0 0 0 1px rgba(43, 139, 132, 0.15), 0 16px 40px -16px rgba(11, 79, 74, 0.25)',
      },
    },
  },
  plugins: [],
};
