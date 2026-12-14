import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-noto-sans)",
          "PingFang SC",
          "Hiragino Sans GB",
          "Microsoft YaHei",
          "system-ui",
          "sans-serif",
        ],
        serif: [
          "var(--font-noto-serif)",
          "Songti SC",
          "STSong",
          "SimSun",
          "Georgia",
          "serif",
        ],
      },
      colors: {
        paper: {
          50: "#fbfaf7",
          100: "#f5f2eb",
          200: "#e8e2d5",
        },
        ink: {
          900: "#141413",
          700: "#3a3936",
          500: "#6b6861",
        },
      },
    },
  },
  plugins: [],
};

export default config;
