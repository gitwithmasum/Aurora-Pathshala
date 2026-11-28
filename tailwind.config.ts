import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        aurora: {
          darkest: "#05161A",
          deepGreen: "#051F20",
          emerald: "#0B2B26",
          forest: "#163832",
          moss: "#235347",
          mint: "#8EB69B",
          paleMint: "#DAF1DE",
          deepTeal: "#072E33",
          teal: "#0C7075",
          cyan: "#0F969C",
          sky: "#6DA5C0",
          steel: "#294D61",
        },
        whiteTheme: {
          bg: "#F3F8FC",
          card: "#FFFFFF",
          sidebar: "#063D3A",
          sidebarActive: "#0A5C57",
          primary: "#087E83",
          secondary: "#0EA5A4",
          accent: "#2563EB",
          success: "#16A36A",
          text: "#172B45",
          muted: "#718096",
          border: "#DFE8EE",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        glass: "0 8px 32px 0 rgba(0, 0, 0, 0.12)",
        glow: "0 0 20px -3px rgba(15, 150, 156, 0.45)",
        emeraldGlow: "0 0 25px -2px rgba(14, 165, 164, 0.35)",
        cardSoft: "0 2px 12px -2px rgba(23, 43, 69, 0.06), 0 1px 3px 0 rgba(23, 43, 69, 0.04)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      backgroundImage: {
        "aurora-gradient": "radial-gradient(ellipse at top right, rgba(15, 150, 156, 0.25), transparent 50%), radial-gradient(ellipse at bottom left, rgba(35, 83, 71, 0.35), transparent 50%)",
        "hybrid-gradient": "linear-gradient(135deg, rgba(5, 31, 32, 0.95) 0%, rgba(7, 46, 51, 0.95) 50%, rgba(5, 22, 26, 0.98) 100%)",
      },
    },
  },
  plugins: [],
};
export default config;
