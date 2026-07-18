import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Single accent color for the app — change here to retheme.
        // Forest-green scale: 50 is the light neutral tint, 600 is the
        // primary button/link color, 900/950 anchor the auth illustration.
        primary: {
          50: '#f0f5f2',
          100: '#dbe9e1',
          200: '#b8d3c4',
          300: '#8fb8a3',
          400: '#619a80',
          500: '#427d63',
          600: '#2b5747',
          700: '#23473a',
          800: '#1c392e',
          900: '#162e25',
          950: '#0d1a17',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
