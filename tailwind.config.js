/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx}", 
    "./src/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          900: '#1e3a8a',
        },
        teal: {
          500: '#14b8a6',
        }
      }
    },
  },
  plugins: [],
}
