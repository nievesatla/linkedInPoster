import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        linkedin: "#0A66C2",
      },
    },
  },
  plugins: [],
};

export default config;
