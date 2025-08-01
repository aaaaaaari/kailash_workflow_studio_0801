/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Map to dark theme colors from globals.css
        border: "#444",
        input: "#444",
        ring: "#0084ff",
        background: "#1a1a1a",
        foreground: "#e0e0e0",
        primary: {
          DEFAULT: "#0084ff",
          foreground: "#ffffff",
        },
        secondary: {
          DEFAULT: "#242424",
          foreground: "#e0e0e0",
        },
        destructive: {
          DEFAULT: "#e74c3c",
          foreground: "#ffffff",
        },
        muted: {
          DEFAULT: "#2a2a2a",
          foreground: "#999",
        },
        accent: {
          DEFAULT: "#0084ff",
          foreground: "#ffffff",
        },
        popover: {
          DEFAULT: "#242424",
          foreground: "#e0e0e0",
        },
        card: {
          DEFAULT: "#242424",
          foreground: "#e0e0e0",
        },
      },
    },
  },
  plugins: [],
}

