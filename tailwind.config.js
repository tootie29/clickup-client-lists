/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
        display: ['"Fraunces"', "Georgia", "serif"],
      },
      colors: {
        ink: {
          50: "#f7f7f5",
          100: "#ededea",
          200: "#d8d8d2",
          300: "#b5b5ad",
          400: "#8a8a82",
          500: "#6b6b62",
          600: "#52524a",
          700: "#3d3d37",
          800: "#26261f",
          900: "#161613",
          950: "#0c0c0a",
        },
        accent: {
          DEFAULT: "#c2410c",
          soft: "#fed7aa",
          dark: "#fb923c",
        },
        surface: {
          DEFAULT: "rgb(var(--surface) / <alpha-value>)",
          raised: "rgb(var(--surface-raised) / <alpha-value>)",
          sunken: "rgb(var(--surface-sunken) / <alpha-value>)",
        },
        border: {
          subtle: "rgb(var(--border-subtle) / <alpha-value>)",
          DEFAULT: "rgb(var(--border) / <alpha-value>)",
          strong: "rgb(var(--border-strong) / <alpha-value>)",
        },
        fg: {
          DEFAULT: "rgb(var(--fg) / <alpha-value>)",
          muted: "rgb(var(--fg-muted) / <alpha-value>)",
          subtle: "rgb(var(--fg-subtle) / <alpha-value>)",
        },
        bg: "rgb(var(--bg) / <alpha-value>)",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 15, 12, 0.04), 0 1px 1px rgba(15, 15, 12, 0.03)",
        "card-dark": "0 1px 2px rgba(0, 0, 0, 0.4), 0 1px 1px rgba(0, 0, 0, 0.3)",
        ring: "0 0 0 1px rgb(var(--border-strong) / 1)",
      },
      animation: {
        "fade-in": "fadeIn 0.2s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(2px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
