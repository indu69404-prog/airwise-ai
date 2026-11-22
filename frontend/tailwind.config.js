/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Sophisticated AirWise AI Design Palette
        navy: {
          DEFAULT: '#0B1925',
          50: '#F0F4F8',
          100: '#D9E3EC',
          200: '#B8C9D9',
          300: '#8FAAC1',
          400: '#6487A5',
          500: '#446887',
          600: '#2E4B65',
          700: '#1C3247',
          800: '#122232',
          900: '#0B1925',
          950: '#060E15',
        },
        charcoal: {
          DEFAULT: '#172B3A',
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#172B3A',
        },
        teal: {
          DEFAULT: '#0D9F8C',
          50: '#F0FDFB',
          100: '#DDF7EF',
          200: '#B8EFE2',
          300: '#7FE1CE',
          400: '#3CCDB4',
          500: '#0D9F8C',
          600: '#0A8272',
          700: '#08675B',
          800: '#075249',
          900: '#06443D',
        },
        mint: {
          DEFAULT: '#DDF7EF',
          50: '#F6FCFA',
          100: '#DDF7EF',
          200: '#C2F0E2',
          300: '#9FE7D1',
          400: '#75DCBE',
          500: '#45CFA8',
        },
        slatebg: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
        },
        brand: {
          navy: '#0B1925',
          teal: '#0D9F8C',
          tealLight: '#3CCDB4',
          tealDark: '#0A8272',
          mint: '#DDF7EF',
          offwhite: '#F8FAFC',
          charcoal: '#172B3A',
          emerald: '#059669',
          emeraldLight: '#10B981',
          sky: '#0284C7',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgb(11 25 37 / 0.04), 0 1px 2px -1px rgb(11 25 37 / 0.04)',
        'card-hover': '0 10px 25px -5px rgb(11 25 37 / 0.08), 0 8px 10px -6px rgb(11 25 37 / 0.04)',
        'glass': '0 8px 32px 0 rgba(11, 25, 37, 0.08)',
        'orb': '0 0 50px rgba(13, 159, 140, 0.35)',
      }
    },
  },
  plugins: [],
}
