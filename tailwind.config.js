/** VIRALAI design tokens. Colours are CSS variables (see src/index.css) so dark/light themes swap cleanly. */
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--c-bg) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        surface2: "rgb(var(--c-surface-2) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        primary: "rgb(var(--c-primary) / <alpha-value>)",
        "primary-ink": "rgb(var(--c-primary-ink) / <alpha-value>)",
        accent: "rgb(var(--c-accent) / <alpha-value>)",
        success: "rgb(var(--c-success) / <alpha-value>)",
        warning: "rgb(var(--c-warning) / <alpha-value>)",
        danger: "rgb(var(--c-danger) / <alpha-value>)",
      },
      fontFamily: {
        display: ["'Bricolage Grotesque'", "system-ui", "sans-serif"],
        body: ["'Inter'", "system-ui", "sans-serif"],
      },
      fontSize: {
        caption: ["0.8125rem", { lineHeight: "1.15rem" }],
        body: ["1rem", { lineHeight: "1.5rem" }],
        h3: ["1.25rem", { lineHeight: "1.6rem", fontWeight: "700" }],
        h2: ["1.75rem", { lineHeight: "2.1rem", fontWeight: "800" }],
        h1: ["clamp(2.25rem, 6vw, 4rem)", { lineHeight: "1.02", fontWeight: "800" }],
      },
      borderRadius: { xl2: "1.25rem" },
    },
  },
  plugins: [],
};
