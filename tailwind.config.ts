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
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        paper: {
          50: "#FAF9F6",
          100: "#F3F1EC",
          200: "#E7E4DC",
        },
        charcoal: {
          950: "#141413",
          900: "#1B1B19",
          850: "#222220",
          800: "#2B2B28",
        },
      },
    },
  },
  plugins: [],
};
export default config;
