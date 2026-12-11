/* «Потік монет» — ЛР №10. Ініціалізація JS-плагінів, підключених через CDN:
   1) Swiper.js 11 — слайдер відгуків;
   2) Fancybox v5 — галерея інтерфейсу (лайтбокс);
   3) Typed.js 2 — ефект друкування в hero.
   Усі бібліотеки на чистому JS (без jQuery).
   ЛР №12: Swiper і Fancybox більше не завантажуються разом зі сторінкою. Їхні секції далеко
   внизу, тому скрипт бібліотеки підтягується, коли секція наближається до екрана
   (IntersectionObserver, запас 600 px) — це прибрало ~75 КБ JS з першого завантаження. */

const LIBS = {
  swiper: {
    src: "https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.js",
    integrity: "sha384-2UI1PfnXFjVMQ7/ZDEF70CR943oH3v6uZrFQGGqJYlvhh4g6z6uVktxYbOlAczav",
  },
  fancybox: {
    src: "https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0.36/dist/fancybox/fancybox.umd.js",
    integrity: "sha384-BodKYo5iRmFaqEaP1o8AAu9hCHqLvNhSWEg12QF1IjPnl1SgsrwQMSMKUB4POJ18",
  },
};

/* Завантаження скрипта один раз; повертає Promise. SRI перевіряє цілісність файлу з CDN. */
const loaded = {};
function loadLib(name) {
  if (!loaded[name]) {
    loaded[name] = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = LIBS[name].src;
      script.integrity = LIBS[name].integrity;
      script.crossOrigin = "anonymous";
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Не вдалося завантажити ${name}`));
      document.head.append(script);
    });
  }
  return loaded[name];
}

/* Викликає init, коли елемент наближається до області перегляду */
function whenNear(element, init) {
  if (!element) return;
  if (!("IntersectionObserver" in window)) return void init();
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        init();
      }
    },
    { rootMargin: "600px 0px" }
  );
  observer.observe(element);
}

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  // Користувач просить менше анімації в налаштуваннях ОС → вимикаємо автоплей і друк.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Swiper.js: відгуки ---------- */
  const initSwiper = () => {
    new Swiper(".reviews-swiper", {
      loop: true, // після останнього слайда — знову перший
      speed: 600, // тривалість анімації переходу, мс
      spaceBetween: 24,
      slidesPerView: 1, // mobile-first: 1 відгук
      grabCursor: true,
      autoplay: reduceMotion
        ? false
        : {
            delay: 4500, // пауза між автопрогортаннями, мс
            disableOnInteraction: false,
            pauseOnMouseEnter: true, // зупинка, поки курсор над відгуком
          },
      pagination: {
        el: ".reviews-pagination",
        clickable: true,
      },
      navigation: {
        prevEl: ".reviews-prev",
        nextEl: ".reviews-next",
      },
      keyboard: { enabled: true, onlyInViewport: true }, // стрілки ← → на клавіатурі
      // Брейкпоінти Swiper працюють за принципом min-width (як sm/md у Tailwind-конфігу проєкту)
      breakpoints: {
        561: { slidesPerView: 2 },
        1024: { slidesPerView: 3 },
      },
      a11y: {
        enabled: true,
        prevSlideMessage: "Попередній відгук",
        nextSlideMessage: "Наступний відгук",
        paginationBulletMessage: "Перейти до відгуку {{index}}",
        slideLabelMessage: "Відгук {{index}} з {{slidesLength}}",
        containerRoleDescriptionMessage: "карусель відгуків",
      },
    });
  };
  // Самостійна робота: слайди будує js/data-render.js з data.json — ініціалізуємо Swiper, коли вони готові
  const reviewsReady = new Promise((resolve) => {
    const wrapper = document.querySelector('[data-render="reviews"]');
    if (!wrapper || wrapper.dataset.ready === "true") return resolve();
    document.addEventListener("potik:reviews-ready", resolve, { once: true });
  });
  whenNear(document.querySelector(".reviews-swiper"), () =>
    Promise.all([loadLib("swiper"), reviewsReady]).then(initSwiper).catch((error) => console.warn(error.message))
  );

  /* ---------- 2. Fancybox v5: галерея ---------- */
  const GALLERY = '[data-fancybox="potik-gallery"]';
  const initFancybox = () => {
    Fancybox.bind(GALLERY, {
      Carousel: {
        transition: "fade", // плавне згасання між знімками
      },
      Images: {
        zoom: true, // збільшення кліком, колесом миші або жестом «щипок»
      },
      Thumbs: {
        type: "classic", // стрічка мініатюр унизу
      },
      Toolbar: {
        display: {
          left: ["infobar"], // «2 / 6»
          middle: ["zoomIn", "zoomOut", "toggle1to1"],
          right: ["slideshow", "thumbs", "close"],
        },
      },
      l10n: {
        CLOSE: "Закрити",
        NEXT: "Наступне фото",
        PREV: "Попереднє фото",
        MODAL: "Закрити вікно можна клавішею Esc",
        ERROR: "Не вдалося завантажити. Спробуйте пізніше",
        IMAGE_ERROR: "Зображення не знайдено",
        TOGGLE_ZOOM: "Змінити масштаб",
        TOGGLE1TO1: "Масштаб 1:1",
        TOGGLE_THUMBS: "Показати мініатюри",
        TOGGLE_SLIDESHOW: "Слайд-шоу",
        TOGGLE_FULLSCREEN: "На весь екран",
        ZOOMIN: "Збільшити",
        ZOOMOUT: "Зменшити",
        ITERATEZOOM: "Змінити масштаб",
        GOTO: "Перейти до фото %d",
      },
    });
  };
  const galleryReady = () => loadLib("fancybox").then(initFancybox);
  let galleryPromise = null;
  const ensureGallery = () => (galleryPromise ||= galleryReady());
  const firstGalleryLink = document.querySelector(GALLERY);
  whenNear(firstGalleryLink, () => ensureGallery().catch((error) => console.warn(error.message)));
  // Клік раніше, ніж бібліотека встигла завантажитись: чекаємо на неї й відкриваємо той самий знімок.
  document.addEventListener("click", (event) => {
    const link = event.target.closest(GALLERY);
    if (!link || typeof Fancybox !== "undefined") return;
    event.preventDefault();
    ensureGallery().then(() => link.click()).catch(() => { window.location.href = link.href; });
  });

  /* ---------- 3. Typed.js: «Відкладай на …» ---------- */
  const typedTarget = document.getElementById("typed-goal");
  if (typeof Typed !== "undefined" && typedTarget && !reduceMotion) {
    typedTarget.textContent = ""; // статичний текст лишається для відключеного JS і reduced motion
    new Typed("#typed-goal", {
      strings: ["відпустку мрії", "новий ноутбук", "подушку безпеки", "навчання"],
      typeSpeed: 55, // швидкість друку, мс на символ
      backSpeed: 30, // швидкість стирання
      backDelay: 1800, // пауза перед стиранням
      startDelay: 400,
      smartBackspace: true, // стирає лише різну частину рядка
      loop: true,
    });
  }
});
