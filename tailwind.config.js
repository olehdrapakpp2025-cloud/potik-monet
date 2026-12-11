/** Tailwind CSS 3 — дизайн-система «Потік монет» (ЛР №4–5).
 *  ЛР №12: конфігурацію перенесено з <script> у index.html, CSS збирається CLI
 *  (npm run build:css) замість Play CDN, який компілював стилі в браузері. */
module.exports = {
  content: ["./*.html", "./js/**/*.js"],
  theme: {
    // Брейкпоінти з ЛР №5 (mobile-first): sm — від 561 px, md — від 861 px
    screens: {
      sm: "561px",
      md: "861px",
    },
    extend: {
      colors: {
        // Палітра Dark Fintech з ЛР №4
        page: "#0A192F",
        inset: "#07121F",
        footer: "#061021",
        scrim: "rgba(7, 18, 31, 0.9)",
        accent: { DEFAULT: "#00F5C4", hover: "#33F7D0", pressed: "#00C9A0" },
        ink: { DEFAULT: "#FFFFFF", muted: "#94A3B8", onaccent: "#0A192F" },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        heading: ["Montserrat", "Inter", "system-ui", "sans-serif"],
      },
      fontSize: {
        // Висота рядка 1.6 — як у дизайн-системі ЛР №4
        xs: ["0.75rem", { lineHeight: "1.6" }],
        sm: ["0.875rem", { lineHeight: "1.6" }],
        base: ["1rem", { lineHeight: "1.6" }],
        lg: ["1.125rem", { lineHeight: "1.6" }],
        "card-title": ["1.25rem", { lineHeight: "1.15" }],
        section: ["clamp(1.75rem, 1.2rem + 2.2vw, 2.75rem)", { lineHeight: "1.15" }],
        hero: ["clamp(2.25rem, 1.2rem + 4.8vw, 4.5rem)", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        figure: ["clamp(2.25rem, 1.5rem + 2.2vw, 3rem)", { lineHeight: "1.05" }],
      },
      spacing: {
        section: "clamp(4rem, 3rem + 5vw, 7rem)",
        header: "4.5rem",
      },
      // 1264 px = 1200 px контенту + 2 × 32 px відступів; video/map — зі змінних :root (css/custom.css)
      maxWidth: { page: "1264px", video: "var(--video-max-width)", map: "var(--map-max-width)" },
      height: { map: "var(--map-height)" },
      borderRadius: { video: "var(--video-radius)", map: "var(--map-radius)" },
      boxShadow: {
        glow: "0 4px 12px rgba(0, 245, 196, 0.4)",
        card: "0 12px 40px rgba(0, 0, 0, 0.25)",
        video: "var(--video-shadow)",
        map: "var(--map-shadow)",
      },
    },
  },
};
