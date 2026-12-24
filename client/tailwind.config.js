/** @type {import('tailwindcss').Config} */
export default {
  // Tells Tailwind which files to scan for class names
  content: ['./index.html', './src/**/*.{ts,tsx}'],

  theme: {
    extend: {
      // Our custom palette, referenced everywhere as bg-ink,
      // text-clay, bg-pine, etc. instead of Tailwind's
      // generic default colors.
      colors: {
        ink: '#171b26',
        'ink-soft': '#2a2f3d',
        paper: '#f5f2ea',
        'paper-card': '#fffefb',
        line: '#e4ddcd',
        pine: '#2f6f5e',
        'pine-deep': '#204b40',
        mustard: '#e2a33d',
        clay: '#c1554a',
        'slate-blue': '#5b6b8c',
      },

      // font-display and font-sans, used throughout the app
      // for headings versus body text.
      fontFamily: {
        display: ['Fraunces', 'serif'],
        sans: ['Inter', 'sans-serif'],
      },
    },
  },

  plugins: [],
};

