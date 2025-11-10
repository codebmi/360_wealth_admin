import type { Config } from "tailwindcss";

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Aureus brand colors - Enhanced for better contrast
        navy: {
          DEFAULT: '#00313C',
          dark: '#001F28',
          darker: '#000F14',
          light: '#004556',
        },
        gold: {
          DEFAULT: '#C6AA76',
          light: '#E5D4A6',
          lighter: '#F5EDD0',
          dark: '#B39A69',
          darker: '#8B7854',
        },
      },
      backgroundImage: {
        'aureus-gradient': 'linear-gradient(135deg, #001F28 0%, #00313C 50%, #001F28 100%)',
        'aureus-gradient-light': 'linear-gradient(135deg, #00313C 0%, #004556 100%)',
        'gold-gradient': 'linear-gradient(135deg, #C6AA76 0%, #E5D4A6 100%)',
      },
    },
  },
  plugins: [],
} satisfies Config;

