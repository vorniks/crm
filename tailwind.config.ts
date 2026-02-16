import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./app/components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#f5f7fb",
        panel: "#ffffff",
        accent: "#0f766e",
        warn: "#b91c1c",
        good: "#166534"
      }
    }
  },
  plugins: []
} satisfies Config;
