/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "../index.html",
    "../src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "hsl(142, 76%, 36%)",
          hover: "hsl(142, 76%, 46%)",
        },
        secondary: {
          DEFAULT: "hsl(210, 40%, 98%)",
        },
      },
    },
  },
  plugins: [],
}