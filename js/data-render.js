/* «Потік монет» — завантаження демонстраційних даних з data/data.json (самостійна робота).
   1) PotikData.load() — fetch + async/await з тайм-аутом 8 с, перевірка структури, кеш;
   2) рендер відгуків (about.html) і порад (goal.html) лише через createElement + textContent.
   Стани: «завантаження», «помилка + Повторити», «порожньо». */
window.PotikData = (() => {
  "use strict";
  const URL_DATA = "data/data.json";
  const TIMEOUT_MS = 8000;
  let cache = null;

  async function fetchJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data || typeof data !== "object" || !data.categories || !Array.isArray(data.reviews)) {
        throw new Error("Неочікувана структура data.json");
      }
      return data;
    } catch (error) {
      throw new Error(error.name === "AbortError" ? "Сервер не відповів за 8 секунд" : error.message);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    load() {
      if (!cache) cache = fetchJson(URL_DATA).catch((error) => { cache = null; throw error; });
      return cache;
    },
  };
})();

(() => {
  "use strict";

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const svgIcon = (name, className) => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", `icon ${className || ""}`.trim());
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", `assets/icons/icons.svg#${name}`);
    svg.append(use);
    return svg;
  };
  const isText = (v, max = 400) => typeof v === "string" && v.trim().length > 0 && v.length <= max;

  /* Помилка з кнопкою «Повторити» */
  function errorBox(message, retry) {
    const box = el("div", "flex flex-col items-start gap-3 rounded-2xl border border-danger/40 bg-danger/5 p-5 text-sm");
    box.append(el("p", "text-danger", `Не вдалося завантажити дані: ${message}.`));
    const button = el("button", "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-accent px-4 py-2 font-semibold text-accent transition hover:bg-accent/10", "Повторити");
    button.type = "button";
    button.prepend(svgIcon("rotate-right"));
    button.addEventListener("click", retry);
    box.append(button);
    return box;
  }

  /* ---------- Відгуки → слайди Swiper ---------- */
  const reviewsRoot = document.querySelector('[data-render="reviews"]');
  // Аватарки — дозволені градієнти (білий список), щоб із JSON не потрапили довільні класи
  const GRADIENTS = new Set(["from-accent to-sky-400", "from-emerald-400 to-teal-600", "from-violet-400 to-fuchsia-500", "from-amber-300 to-orange-500", "from-rose-400 to-pink-600", "from-cyan-300 to-blue-500"]);

  function reviewSlide(review) {
    const slide = el("div", "swiper-slide !h-auto");
    const figure = el("figure", "flex h-full flex-col gap-6 rounded-2xl border border-white/10 bg-inset p-7 transition-colors duration-300 hover:border-accent/35");
    const rating = Math.min(5, Math.max(1, Math.round(review.rating)));
    const stars = el("p", "flex gap-1 text-sm text-star");
    stars.setAttribute("role", "img");
    stars.setAttribute("aria-label", `Оцінка ${rating} з 5`);
    for (let i = 1; i <= 5; i++) stars.append(i <= rating ? svgIcon("star") : svgIcon("star-regular", "text-ink-muted/50"));
    const quote = el("blockquote", "flex-1 text-ink/90");
    quote.append(el("p", "", `«${review.text}»`));
    const caption = el("figcaption", "flex items-center gap-4");
    const gradient = GRADIENTS.has(review.gradient) ? review.gradient : "from-accent to-sky-400";
    const avatar = el("span", `grid size-12 flex-none place-items-center rounded-full bg-gradient-to-br ${gradient} font-heading text-sm font-semibold text-[#0A192F]`, (review.initials || "").slice(0, 2));
    avatar.setAttribute("aria-hidden", "true");
    const who = el("span", "flex flex-col");
    who.append(el("span", "font-semibold", review.name), el("span", "text-xs text-ink-muted", review.role || ""));
    caption.append(avatar, who);
    figure.append(stars, quote, caption);
    slide.append(figure);
    return slide;
  }

  async function renderReviews() {
    reviewsRoot.setAttribute("aria-busy", "true");
    try {
      const data = await window.PotikData.load();
      const reviews = data.reviews.filter((r) => r && isText(r.name, 60) && isText(r.text) && Number.isFinite(r.rating));
      if (reviews.length === 0) {
        reviewsRoot.replaceChildren(el("div", "swiper-slide", "Відгуків поки немає."));
      } else {
        reviewsRoot.replaceChildren(...reviews.map(reviewSlide));
      }
      reviewsRoot.dataset.ready = "true";
      document.dispatchEvent(new CustomEvent("potik:reviews-ready"));
    } catch (error) {
      const slide = el("div", "swiper-slide");
      slide.append(errorBox(error.message, renderReviews));
      reviewsRoot.replaceChildren(slide);
    } finally {
      reviewsRoot.setAttribute("aria-busy", "false");
    }
  }
  if (reviewsRoot) renderReviews();

  /* ---------- Поради → картки ---------- */
  const tipsRoot = document.querySelector('[data-render="tips"]');
  async function renderTips() {
    try {
      const data = await window.PotikData.load();
      const tips = (Array.isArray(data.tips) ? data.tips : []).filter((t) => t && isText(t.title, 80) && isText(t.text));
      if (tips.length === 0) {
        tipsRoot.replaceChildren(el("p", "text-sm text-ink-muted", "Порад поки немає."));
        return;
      }
      const list = el("ul", "grid grid-cols-1 gap-6 md:grid-cols-3");
      list.setAttribute("role", "list");
      tips.forEach((tip, i) => {
        const card = el("li", "flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-6");
        card.append(el("span", "text-xs font-semibold text-accent", String(i + 1).padStart(2, "0")));
        card.append(el("h3", "font-heading text-card-title font-semibold", tip.title));
        card.append(el("p", "text-ink-muted", tip.text));
        list.append(card);
      });
      tipsRoot.replaceChildren(list);
    } catch (error) {
      tipsRoot.replaceChildren(errorBox(error.message, renderTips));
    }
  }
  if (tipsRoot) renderTips();
})();
