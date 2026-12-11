import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // From the SwisSchools logo
        navy: {
          DEFAULT: "#092759",
          900: "#05183A",
          700: "#0C2F6B",
          600: "#16458A",
          500: "#2C5AA0",
        },
        brand: {
          DEFAULT: "#E30510",
          700: "#9E0810",
          600: "#C20410",
          100: "#FBD2D3",
          50: "#FEECEC",
        },
        ink: {
          DEFAULT: "#34435F", // body text (navy-grey)
          muted: "#4A5A78",
          soft: "#8793A8",
        },
        line: "rgba(9,39,89,.18)",
        paper: "#E8EEF6",
        stone: "#F4F7FB", // page ground, from the design demo
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      maxWidth: {
        container: "1220px",
        prose: "68ch",
      },
      letterSpacing: {
        tightest: "-0.03em",
      },
      boxShadow: {
        card: "0 1px 2px rgba(9,39,89,.05)",
        hover: "0 12px 34px rgba(9,39,89,.12)",
      },
    },
  },
  plugins: [],
};

export default config;
