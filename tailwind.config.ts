import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Swiss theme: white ground, red accent, near-black for text and
        // dark surfaces. The token is still called `navy` so the hundreds of
        // text-navy / bg-navy usages keep working; it now holds the dark
        // neutral rather than a blue.
        navy: {
          DEFAULT: "#16161A",
          900: "#0B0B0D",
          700: "#26262C",
          600: "#35353D",
          500: "#4A4A54",
        },
        brand: {
          DEFAULT: "#E30510",
          700: "#9E0810",
          600: "#C20410",
          100: "#FBD2D3",
          50: "#FEECEC",
        },
        ink: {
          DEFAULT: "#2A2A30",
          muted: "#5C5C63",
          soft: "#8E8E96",
        },
        line: "rgba(0,0,0,.14)",
        paper: "#F6F6F7", // alternating band
        stone: "#FFFFFF", // page ground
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
