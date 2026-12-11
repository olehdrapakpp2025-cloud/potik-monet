/** Tailwind CSS 3 — дизайн-система «Потік монет» (ЛР №4–5).
 *  ЛР №12: конфігурацію перенесено з <script> у index.html, CSS збирається CLI
 *  (npm run build:css) замість Play CDN, який компілював стилі в браузері. */
module.exports = {
  content: ["./*.html", "./js/**/*.js"],
  // Перемикач теми ставить клас dark на <html> (js/theme.js)
  darkMode: "class",
  theme: {
    // Брейкпоінти з ЛР №5 (mobile-first): sm — від 561 px, md — від 861 px
    screens: {
      sm: "561px",
      md: "861px",
    },
    extend: {
      // Самостійна робота: кольори — CSS-змінні (значення для світлої й темної тем у src/input.css),
      // тож ті самі класи bg-page, text-ink, text-accent працюють в обох темах.
      // white перевизначено як «колір накладок»: bg-white/5, border-white/10 у світлій темі стають темними.
      colors: {
        page: "rgb(var(--c-page) / <alpha-value>)",
        inset: "rgb(var(--c-inset) / <alpha-value>)",
        footer: "rgb(var(--c-footer) / <alpha-value>)",
        scrim: "var(--c-scrim)",
        white: "rgb(var(--c-overlay) / <alpha-value>)",
        accent: {
          DEFAULT: "rgb(var(--c-accent) / <alpha-value>)",
          hover: "rgb(var(--c-accent-hover) / <alpha-value>)",
          pressed: "rgb(var(--c-accent-pressed) / <alpha-value>)",
        },
        // Статусні кольори: свої значення для кожної теми, щоб текст мав контраст ≥ 4,5:1
        danger: "rgb(var(--c-danger) / <alpha-value>)",
        success: "rgb(var(--c-success) / <alpha-value>)",
        star: "rgb(var(--c-star) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--c-ink) / <alpha-value>)",
          muted: "rgb(var(--c-ink-muted) / <alpha-value>)",
          onaccent: "rgb(var(--c-onaccent) / <alpha-value>)",
        },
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
        glow: "0 4px 12px rgb(var(--c-accent) / 0.4)",
        card: "var(--shadow-card)",
        video: "var(--video-shadow)",
        map: "var(--map-shadow)",
      },
    },
  },
};
