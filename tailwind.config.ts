import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        serra: {
          felt: '#2d5a27',
          gold: '#c9933a',
        }
      },
      fontFamily: {
        display: ['var(--font-playfair)'],
        mono: ['var(--font-dm-mono)'],
        sans: ['system-ui', 'sans-serif'], // Fallback
      }
    },
  },
  plugins: [],
};

export default config;
