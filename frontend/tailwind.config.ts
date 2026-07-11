import type { Config } from "tailwindcss";

/**
 * Design tokens distilled from the wellness-app reference:
 * warm blush background, soft pastel cards, frosted white panels,
 * large radii, calm airy spacing.
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blush: {
          DEFAULT: "#EADBD0",
          light: "#F2E4DA",
          deep: "#E4D0C3",
        },
        card: {
          lavender: "#C9CDEC",
          sun: "#F0DE7A",
          sage: "#BCD4C6",
          peach: "#F3DED0",
        },
        // Severity ramp for word highlights (good -> severe).
        sev: {
          good: "#8FBF9F",
          minor: "#E7C948",
          moderate: "#E9A66B",
          severe: "#E07A63",
          omission: "#A8AFBD",
        },
        ink: {
          DEFAULT: "#2A2622",
          soft: "#6B635B",
        },
      },
      borderRadius: {
        xl: "24px",
        "2xl": "32px",
        "3xl": "40px",
      },
      boxShadow: {
        soft: "0 20px 60px -25px rgba(120, 90, 70, 0.35)",
        card: "0 12px 40px -20px rgba(120, 90, 70, 0.30)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
