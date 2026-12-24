import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        canvas: "#F6F5F1",
        surface: "#FFFFFF",
        subtle: "#EFEDE7",
        line: "#E2DFD7",
        "line-strong": "#CFCBC0",
        ink: {
          DEFAULT: "#191C1A",
          secondary: "#525854",
          muted: "#737873",
        },
        accent: {
          DEFAULT: "#1B4D3E",
          hover: "#143A2F",
          soft: "#EAF2EE",
        },
      },
    },
  },
  plugins: [],
};

export default config;
