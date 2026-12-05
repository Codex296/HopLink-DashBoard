/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gis: {
          bg: '#090d14',
          surface: '#0f1622',
          elevated: '#151e2e',
          panel: '#111927',
          border: '#1f2b3e',
          borderStrong: '#2c3d57',
          text: '#e6edf6',
          muted: '#8ea0b8',
          subtle: '#5e718a',
          red: '#e5484d',
          redMuted: 'rgba(229, 72, 77, 0.14)',
          orange: '#f76b15',
          orangeMuted: 'rgba(247, 107, 21, 0.14)',
          amber: '#f5a623',
          green: '#30a46c',
          greenMuted: 'rgba(48, 164, 108, 0.14)',
          blue: '#3b82f6',
          blueMuted: 'rgba(59, 130, 246, 0.14)',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
    },
  },
  plugins: [],
};
