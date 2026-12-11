# Потік монет

MVP вебзастосунку «Розумний бюджет»: облік доходів і витрат з діаграмою за категоріями, калькулятор фінансової цілі та лендинг сервісу (5 сторінок).
Навчальний проєкт з курсу «Веб-розробка та дизайн» (НУ «Львівська політехніка», ст. гр. ПП-21, Драпак О.Р.).

## Демо

- GitHub Pages: https://olehdrapakpp2025-cloud.github.io/potik-monet/
- Netlify: https://potikmonet.netlify.app/
- Vercel: https://potik-monet.vercel.app/

## Сторінки

| Сторінка | Що є |
|---|---|
| `index.html` | лендинг: симулятор заощаджень, переваги, курси НБУ, розділи сайту |
| `budget.html` | **«Мій бюджет»** — облік доходів і витрат, підсумки, норма заощаджень, діаграма за категоріями |
| `goal.html` | калькулятор фінансової цілі (ЛР №11) і поради з `data/data.json` |
| `about.html` | галерея (Fancybox), відео, слайдер відгуків (Swiper) з `data/data.json` |
| `contacts.html` | форма зворотного зв'язку з валідацією RegEx, FAQ, карта |

## Можливості

- облік операцій: сума в копійках (без похибок float), білий список категорій, дата не в майбутньому, ліміт 500 записів;
- дані лише в браузері (`localStorage`, ключ `potik-budget-v1`), пошкоджені записи відкидаються;
- світла й темна тема (`dark:` у Tailwind, вибір зберігається в `localStorage`, без нього — системна);
- категорії, приклад місяця, відгуки й поради завантажуються з `data/data.json` через `fetch` + `async/await` (тайм-аут 8 с, стан помилки з кнопкою «Повторити»);
- Swiper і Fancybox підвантажуються лише біля своїх секцій; іконки — SVG-спрайт; шрифти — зі свого домену;
- Open Graph і Twitter Card (`assets/images/og-image.png`), `robots.txt`, `sitemap.xml`, Vercel Web Analytics;
- CI/CD: GitHub Actions перевіряє код і деплоїть на Vercel (`.github/workflows/deploy.yml`).

## Технології

- HTML5, Tailwind CSS 3 (збирається Tailwind CLI у `css/tailwind.css`), власні стилі `css/custom.css`
- Vanilla JavaScript: `js/theme.js`, `js/data-render.js`, `js/budget.js`, `js/widget.js`, `js/main.js`, `js/validation.js`, `js/plugins.js`
- Swiper.js 11, Fancybox v5, Typed.js 2 — CDN jsDelivr з SRI
- хостинг: Vercel (основний), GitHub Pages, Netlify

## Локальний запуск

```
npm ci
npm run build:css   # після змін класів Tailwind
npm start           # http://localhost:3000
npm test            # перевірки структури сторінок і JS
```

## Історія

- ЛР №5 — семантичний HTML і CSS-каркас
- ЛР №6 — Tailwind CSS, компоненти, адаптивність
- ЛР №7 — повноцінний лендинг: відео, карта, інформер
- ЛР №8 — Git, GitHub, деплой на GitHub Pages і Netlify
- ЛР №9 — форма зворотного зв'язку, валідація RegEx + JavaScript, деплой на Vercel
- ЛР №10 — Swiper.js, Fancybox, Typed.js через CDN; прототип у StackBlitz
- ЛР №11 — інтерактивний віджет «Калькулятор фінансової цілі»
- ЛР №12 — Lighthouse-оптимізація, CI/CD через GitHub Actions
- Самостійна робота — MVP «Розумний бюджет»: 5 сторінок, облік бюджету, тема, data.json
- Автор: Драпак О.Р., ст. гр. ПП-21
