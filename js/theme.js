/* «Потік монет» — перемикач світлої/темної теми (самостійна робота).
   Тема — клас dark на <html> (Tailwind darkMode: "class"). Початкову тему ставить короткий
   скрипт у <head> ще до першого кадру; тут — кнопка, збереження вибору й реакція на системну тему. */
(() => {
  "use strict";

  const KEY = "potik-theme";
  const root = document.documentElement;
  const button = document.getElementById("theme-toggle");
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  const readSaved = () => {
    try {
      const value = localStorage.getItem(KEY);
      return value === "dark" || value === "light" ? value : null; // лише відомі значення
    } catch {
      return null; // localStorage заблоковано (приватний режим) — працюємо без збереження
    }
  };

  const apply = (isDark) => {
    root.classList.toggle("dark", isDark);
    if (button) button.setAttribute("aria-pressed", String(isDark));
  };

  apply(root.classList.contains("dark"));

  if (button) {
    button.addEventListener("click", () => {
      const isDark = !root.classList.contains("dark");
      apply(isDark);
      try {
        localStorage.setItem(KEY, isDark ? "dark" : "light");
      } catch {
        /* вибір діятиме до перезавантаження */
      }
    });
  }

  // Поки користувач нічого не обрав, сайт іде за системною темою
  systemDark.addEventListener("change", (event) => {
    if (!readSaved()) apply(event.matches);
  });
})();
