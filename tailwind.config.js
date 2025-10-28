/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Dark mode colors
        dark: {
          bg: '#0A0A0B',
          card: '#1A1B1E',
          border: '#2A2B2E',
          text: {
            primary: '#FFFFFF',
            secondary: '#A1A1AA',
            muted: '#71717A',
          },
        },
        // Accent colors for dark mode
        accent: {
          blue: '#3B82F6',
          green: '#10B981',
          orange: '#F97316',
          purple: '#A855F7',
        },
        // RideLvl brand colors
        'bright-orange': '#FF7A06',
        'bright-blue': '#0089D8',
        'sky-blue': '#CAF0F8',
        'night-blue': '#03045E',
        'punchy-green': '#3ACC09',
        // Custom colors for the skiing theme
        snow: {
          50: '#fafafa',
          100: '#f4f4f5',
          200: '#e4e4e7',
          300: '#d4d4d8',
          400: '#a1a1aa',
          500: '#71717a',
          600: '#52525b',
          700: '#3f3f46',
          800: '#27272a',
          900: '#18181b',
        },
        mountain: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        }
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
}