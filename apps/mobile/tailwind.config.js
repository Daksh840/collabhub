/** @type {import('tailwindcss').Config} */
module.exports = {
  // NativeWind v4 scans these paths for class usage
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    '../../packages/ui-components/src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // CollabHub brand palette
        brand: {
          50: '#f3f0ff',
          100: '#e9e3ff',
          200: '#d5cbff',
          300: '#b5a3ff',
          400: '#9171ff',
          500: '#7c3aed', // Primary
          600: '#6d28d9',
          700: '#5b21b6',
          800: '#4c1d95',
          900: '#3b1578',
          950: '#1e0a3e',
        },
        surface: {
          DEFAULT: '#0f0a1e',
          secondary: '#1a1333',
          tertiary: '#251d45',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
