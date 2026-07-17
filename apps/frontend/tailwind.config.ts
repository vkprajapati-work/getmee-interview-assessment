import colors from 'tailwindcss/colors';
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Single accent color for the app — change here to retheme.
        primary: colors.indigo,
      },
    },
  },
  plugins: [],
} satisfies Config;
