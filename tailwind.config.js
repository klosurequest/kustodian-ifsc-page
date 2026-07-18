/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Matched to the live Kustodian.Life web dashboard.
        brand: "#1E6BF1",      // primary blue (sidebar active, buttons, logo)
        brandDark: "#1656C9",  // hover
        brandSoft: "#E8F1FF",  // tints / hero gradient
        navy: "#1B2A4A",       // headings / dark text
        cyan: "#49C8E0",
        lavender: "#DBB9EF",   // "ACTIVE" pill
        teal: "#0FB390",       // count pills
        canvas: "#F4F8FE",     // page background
        ink: "#0B1220",
        muted: "#7A869A",
        line: "#E3E9F2",
        banner: "#FDF4DC",     // cream notice strip
        bannerText: "#8A6D00",
        success: "#04A24C",
        warning: "#FCDC0C",
        danger: "#E21C3D",
        info: "#1C4494",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(27,42,74,0.06), 0 1px 2px rgba(27,42,74,0.04)",
        cardHover: "0 10px 30px rgba(30,107,241,0.12)",
        side: "2px 0 12px rgba(27,42,74,0.04)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};
