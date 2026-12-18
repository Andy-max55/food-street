import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        alabaster: {
          DEFAULT: "#FBFBF9",
        },
        pearl: {
          DEFAULT: "#F3F2EE",
          hover: "#EAE8E2",
        },
        anthracite: {
          DEFAULT: "#18181B",
        },
        warmgray: {
          DEFAULT: "#6B6B68",
        },
        carmine: {
          DEFAULT: "#C8232C",
          hover: "#A81B23",
        },
        // Couleurs legacy conservées pour le back-office /admin
        charcoal: {
          DEFAULT: "#0E0E10",
          light: "#18181B",
          card: "#1F1F23",
        },
        ivory: {
          DEFAULT: "#FAF7F2",
          dark: "#F2ECE1",
        },
        ember: {
          DEFAULT: "#C8232C",
          hover: "#A81B23",
          light: "#F3F2EE",
        },
        amber: {
          DEFAULT: "#E9B44C",
          light: "#F3F2EE",
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        display: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        serif: ["var(--font-instrument-serif)", "Georgia", "serif"],
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { transform: "translateX(-150%)" },
          "50%, 100%": { transform: "translateX(150%)" },
        },
      },
      animation: {
        marquee: "marquee 34s linear infinite",
        shimmer: "shimmer 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
