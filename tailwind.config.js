/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        polair: {
          blue: "#287d70",
          dark: "#174f47",
          light: "#e8f1ec",
        },
      },
    },
  },
  plugins: [],
};
