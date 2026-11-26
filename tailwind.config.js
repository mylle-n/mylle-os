
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#090B10",
        sidebar: "#11151D",
        surface: "#171D28",
        border: "#222B3A",
        primary: "#8B5CF6",
        secondary: "#3B82F6",
        success: "#22C55E",
        danger: "#EF4444",
        foreground: "#F1F5F9",
        muted: "#94A3B8",
      },
    },
  },
  plugins: [],
};
