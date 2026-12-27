/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Obsidian Charcoal (primary dark)
        plum: {
          DEFAULT: '#12141A',
          dark: '#0A0B0F',
          soft: '#1F2430',
          muted: '#333A4A',
          light: '#4C556B',
          tint: '#F1F2F6',
          border: '#DCDEE6',
        },
        // Vibrant Terracotta Coral (primary accent)
        champagne: {
          DEFAULT: '#E05A3A',
          dark: '#C44326',
          deep: '#A1341B',
          light: '#F6B8A8',
          tint: '#FFF1ED',
          soft: '#FCE4DD',
        },
        // Crisp Alabaster (surface neutrals)
        ivory: {
          DEFAULT: '#F6F7FA',
          warm: '#ECEEF3',
          soft: '#FAFBFD',
        },
        ink: {
          DEFAULT: '#12141A',
          secondary: '#5A6070',
          muted: '#8A90A0',
        },
        line: {
          DEFAULT: '#E5E7EE',
          strong: '#D1D5E0',
        },
        // Crimson Rose (destructive / error)
        burgundy: {
          DEFAULT: '#C8284B',
          tint: '#FDF0F3',
          border: '#F5C2CE',
        },
        // Warm Amber (secondary highlight)
        amberaccent: {
          DEFAULT: '#D9822B',
          tint: '#FEF6EC',
          border: '#F7DCBC',
        },
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
        panel: '14px',
      },
      boxShadow: {
        card: '0 2px 10px -2px rgba(18, 20, 26, 0.06), 0 1px 2px rgba(18, 20, 26, 0.04)',
        elevated: '0 14px 34px -8px rgba(18, 20, 26, 0.14), 0 4px 10px -2px rgba(18, 20, 26, 0.06)',
        soft: '0 1px 3px rgba(18, 20, 26, 0.06)',
      },
    },
  },
  plugins: [],
};
