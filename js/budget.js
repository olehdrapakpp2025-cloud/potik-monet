/* «Потік монет» — віджет «Мій бюджет» (самостійна робота, варіант 10 «Розумний бюджет»).
   Облік доходів і витрат за місяць: форма з валідацією, підсумки, норма заощаджень,
   діаграма витрат за категоріями, список операцій із видаленням.

   Бізнес-правила:
   - сума зберігається в копійках (ціле число), щоб 0,1 + 0,2 не давало 0,30000000000000004;
   - залишок = доходи − витрати; норма заощаджень = залишок / доходи × 100% (без доходів — «—»);
   - частка категорії = витрати категорії / усі витрати місяця × 100%;
   - дані — лише в localStorage цього браузера; пошкоджені записи відкидаються.
   Захист: білі списки типів і категорій, RegEx для суми, межі дати, ліміт записів,
   виведення лише через textContent, ізоляція в IIFE. */
(() => {
  "use strict";

  const root = document.querySelector("[data-budget]");
  if (!root) return;

  const STORAGE_KEY = "potik-budget-v1";
  const MAX_OPS = 500;
  const MAX_KOP = 100_000_000; // 1 000 000 ₴
  const MIN_DATE = "2020-01-01";
  const NOTE_MAX = 80;
  const AMOUNT_RE = /^\d{1,7}(?:[.,]\d{1,2})?$/; // 250 | 250,5 | 250.50 — без знаків, пробілів, «e»
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const TYPES = new Set(["income", "expense"]);
  const NBSP = " ";

  /* ---------- Елементи ---------- */
  const $ = (id) => document.getElementById(id);
  const form = $("budget-form");
  const el = {
    category: $("op-category"),
    amount: $("op-amount"),
    date: $("op-date"),
    note: $("op-note"),
    noteCounter: $("op-note-counter"),
    submit: $("op-submit"),
    status: $("budget-status"),
    demo: $("budget-demo"),
    clear: $("budget-clear"),
    month: $("budget-month"),
    income: $("sum-income"),
    expense: $("sum-expense"),
    balance: $("sum-balance"),
    rate: $("sum-rate"),
    insight: $("budget-insight"),
    chart: $("budget-chart"),
    chartEmpty: $("budget-chart-empty"),
    list: $("budget-list"),
    listTitle: $("budget-list-title"),
    count: $("budget-count"),
    empty: $("budget-empty"),
  };
  const missing = Object.entries(el).filter(([, node]) => !node).map(([key]) => key);
  if (!form || missing.length) {
    console.warn(`«Мій бюджет»: немає елементів ${missing.join(", ")} — віджет вимкнено`);
    return; // Fail-Safe: решта сторінки працює
  }

  /* ---------- Форматування ---------- */
  const moneyFmt = new Intl.NumberFormat("uk-UA", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const money = (kop) => `${moneyFmt.format(kop / 100)}${NBSP}₴`;
  const signed = (kop) => (kop < 0 ? `−${money(-kop)}` : money(kop));
  const monthFmt = new Intl.DateTimeFormat("uk-UA", { month: "long", year: "numeric" });
  const dayFmt = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "short" });
  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    if (b >= 11 && b <= 14) return many;
    if (a === 1) return one;
    if (a >= 2 && a <= 4) return few;
    return many;
  };
  const pad = (n) => String(n).padStart(2, "0");
  const todayIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; // локальна дата, не UTC
  };
  const monthOf = (iso) => iso.slice(0, 7);
  const monthLabel = (ym) => {
    const [y, m] = ym.split("-").map(Number);
    const label = monthFmt.format(new Date(y, m - 1, 1));
    return label.charAt(0).toUpperCase() + label.slice(1);
  };
  const isRealDate = (iso) => {
    if (!DATE_RE.test(iso)) return false;
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d; // відсікає 2026-02-31
  };

  /* ---------- Стан ---------- */
  let categories = { income: new Map(), expense: new Map() };
  let demoMonth = [];
  let ops = [];
  let storageOk = true;
  let selectedMonth = monthOf(todayIso());
  const touched = new Set();

  /* ---------- Збереження ---------- */
  function loadOps() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      storageOk = false;
      return [];
    }
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("not array");
      const clean = parsed.filter(isValidStoredOp).slice(0, MAX_OPS);
      if (clean.length !== parsed.length) {
        const n = parsed.length - clean.length;
        setStatus(`Пропущено ${n} ${plural(n, "пошкоджений запис", "пошкоджені записи", "пошкоджених записів")}.`, "warn");
      }
      return clean;
    } catch {
      setStatus("Збережені дані пошкоджені, тому облік почато з нуля.", "warn");
      return [];
    }
  }

  function isValidStoredOp(op) {
    return (
      op && typeof op === "object" &&
      typeof op.id === "string" && op.id.length <= 40 &&
      TYPES.has(op.type) &&
      typeof op.category === "string" && op.category.length <= 30 &&
      Number.isInteger(op.amount) && op.amount > 0 && op.amount <= MAX_KOP &&
      typeof op.date === "string" && isRealDate(op.date) &&
      typeof op.note === "string" && op.note.length <= NOTE_MAX
    );
  }

  function saveOps() {
    if (!storageOk) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ops));
    } catch {
      storageOk = false;
      setStatus("Не вдалося зберегти: сховище браузера недоступне або переповнене.", "warn");
    }
  }

  const newId = () => `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  /* ---------- Повідомлення ---------- */
  function setStatus(text, tone = "info") {
    el.status.textContent = text;
    el.status.classList.toggle("text-danger", tone === "warn");
    el.status.classList.toggle("text-ink-muted", tone !== "warn");
  }

  const ERROR_CLASSES = ["border-danger", "ring-2", "ring-danger/30"];
  function svgIcon(name, className) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", `icon ${className || ""}`.trim());
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", `assets/icons/icons.svg#${name}`);
    svg.append(use);
    return svg;
  }
  function showError(input, message) {
    input.classList.add(...ERROR_CLASSES);
    input.classList.remove("border-white/15");
    input.setAttribute("aria-invalid", "true");
    const box = $(`error-${input.id}`);
    const text = document.createElement("span");
    text.textContent = message;
    box.replaceChildren(svgIcon("circle-exclamation", "mt-1"), text);
    box.classList.replace("hidden", "flex");
  }
  function clearError(input) {
    input.classList.remove(...ERROR_CLASSES);
    input.classList.add("border-white/15");
    input.setAttribute("aria-invalid", "false");
    const box = $(`error-${input.id}`);
    box.replaceChildren();
    box.classList.replace("flex", "hidden");
  }

  /* ---------- Валідація ---------- */
  const currentType = () => {
    const checked = form.querySelector('input[name="op-type"]:checked');
    return checked && TYPES.has(checked.value) ? checked.value : null;
  };

  const validators = {
    category() {
      const type = currentType();
      if (!type) return { error: "Оберіть тип операції." };
      const value = el.category.value;
      if (!categories[type].has(value)) return { error: "Оберіть категорію зі списку." }; // білий список
      return { value };
    },
    amount() {
      const raw = el.amount.value.trim().replace(/\s/g, "");
      if (raw === "") return { error: "Введіть суму, наприклад 250 або 250,50." };
      if (raw.startsWith("-")) return { error: "Сума не може бути від’ємною — тип задає «Дохід» чи «Витрата»." };
      if (!AMOUNT_RE.test(raw)) return { error: "Лише цифри й до 2 знаків після коми, наприклад 1250,99." };
      const [whole, frac = ""] = raw.split(/[.,]/);
      const kop = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
      if (kop <= 0) return { error: "Сума має бути більшою за 0." };
      if (kop > MAX_KOP) return { error: "Максимум 1 000 000 ₴ за одну операцію." };
      return { value: kop };
    },
    date() {
      const value = el.date.value;
      if (!value) return { error: "Оберіть дату операції." };
      if (!isRealDate(value)) return { error: "Неіснуюча дата. Формат: рік-місяць-день." };
      if (value < MIN_DATE) return { error: "Дата не раніше 1 січня 2020 року." };
      if (value > todayIso()) return { error: "Дата не може бути в майбутньому." };
      return { value };
    },
    note() {
      const value = el.note.value.replace(/\s+/g, " ").trim();
      if (value.length > NOTE_MAX) return { error: `Не більше ${NOTE_MAX} символів.` };
      return { value };
    },
  };
  const inputs = { category: el.category, amount: el.amount, date: el.date, note: el.note };

  function check(name, show) {
    const result = validators[name]();
    if (result.error) {
      if (show) showError(inputs[name], result.error);
    } else {
      clearError(inputs[name]);
    }
    return result;
  }

  /* ---------- Категорії ---------- */
  function fillCategories() {
    const type = currentType() || "expense";
    const previous = el.category.value;
    const options = [new Option("Оберіть категорію", "")];
    categories[type].forEach((name, id) => options.push(new Option(name, id)));
    el.category.replaceChildren(...options);
    if (categories[type].has(previous)) el.category.value = previous;
  }

  // Якщо data.json не завантажився, назв категорій немає — показуємо це чесно, а не «Інше» для всього
  const categoryName = (op) =>
    categories[op.type].size === 0 ? "Категорія (назви не завантажились)" : categories[op.type].get(op.category) || "Інше";

  /* ---------- Розрахунки ---------- */
  function summarize(monthOps) {
    let income = 0, expense = 0;
    const byCategory = new Map();
    for (const op of monthOps) {
      if (op.type === "income") income += op.amount;
      else {
        expense += op.amount;
        byCategory.set(op.category, (byCategory.get(op.category) || 0) + op.amount);
      }
    }
    const balance = income - expense;
    const rate = income > 0 ? Math.round((balance / income) * 100) : null; // без ділення на 0
    const rows = [...byCategory.entries()]
      .map(([id, sum]) => ({ id, name: categoryName({ type: "expense", category: id }), sum, share: expense > 0 ? (sum / expense) * 100 : 0 }))
      .sort((a, b) => b.sum - a.sum);
    return { income, expense, balance, rate, rows };
  }

  /* ---------- Рендер ---------- */
  function renderMonths() {
    const months = new Set(ops.map((op) => monthOf(op.date)));
    months.add(monthOf(todayIso()));
    months.add(selectedMonth);
    const sorted = [...months].sort().reverse();
    el.month.replaceChildren(...sorted.map((ym) => new Option(monthLabel(ym), ym)));
    el.month.value = selectedMonth;
  }

  function renderSummary(monthOps) {
    const s = summarize(monthOps);
    el.income.textContent = money(s.income);
    el.expense.textContent = money(s.expense);
    el.balance.textContent = signed(s.balance);
    el.balance.classList.toggle("text-danger", s.balance < 0);
    el.rate.textContent = s.rate === null ? "—" : `${s.rate}%`;

    // Підказка: найбільша стаття і що буде, якщо відкладати залишок
    let insight;
    if (monthOps.length === 0) insight = "Додай перший дохід або витрату — тут з’явиться підказка.";
    else if (s.income === 0) insight = "Є лише витрати. Додай дохід за місяць, щоб побачити залишок і норму заощаджень.";
    else if (s.balance < 0) insight = `Витрати перевищують доходи на ${money(-s.balance)}. Переглянь найбільшу статтю — «${s.rows[0].name}».`;
    else {
      const top = s.rows[0];
      const topText = top ? `Найбільша стаття — «${top.name}» (${Math.round(top.share)}% витрат). ` : "";
      insight = `${topText}Якщо відкладати залишок ${money(s.balance)} щомісяця, за рік збереш ${money(s.balance * 12)}.`;
    }
    el.insight.textContent = insight;

    // Діаграма: горизонтальні смуги, довжина відносно найбільшої категорії
    el.chart.replaceChildren();
    el.chartEmpty.hidden = s.rows.length > 0;
    const max = s.rows.length ? s.rows[0].sum : 1;
    for (const row of s.rows) {
      const li = document.createElement("li");
      li.className = "flex flex-col gap-1.5";
      const top = document.createElement("div");
      top.className = "flex items-baseline justify-between gap-4 text-sm";
      const name = document.createElement("span");
      name.textContent = row.name;
      const value = document.createElement("span");
      value.className = "whitespace-nowrap font-semibold tabular-nums";
      value.textContent = `${money(row.sum)} · ${row.share < 1 ? "<1" : Math.round(row.share)}%`;
      top.append(name, value);
      const track = document.createElement("div");
      track.className = "h-2.5 overflow-hidden rounded-full bg-white/10";
      track.setAttribute("aria-hidden", "true");
      const bar = document.createElement("div");
      bar.className = "h-full rounded-full bg-accent transition-[width] duration-300";
      bar.style.width = `${Math.max(2, (row.sum / max) * 100)}%`;
      bar.title = `${row.name}: ${money(row.sum)}`;
      track.append(bar);
      li.append(top, track);
      el.chart.append(li);
    }
  }

  function renderList(monthOps) {
    const sorted = [...monthOps].sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));
    el.list.replaceChildren();
    for (const op of sorted) {
      const li = document.createElement("li");
      li.className = "flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 max-sm:flex-wrap max-sm:gap-x-3 max-sm:gap-y-1";
      li.dataset.id = op.id;

      const badge = svgIcon(op.type === "income" ? "arrow-trend-up" : "arrow-trend-down", op.type === "income" ? "text-success" : "text-ink-muted");
      const text = document.createElement("div");
      text.className = "flex min-w-0 flex-1 flex-col";
      const title = document.createElement("span");
      title.className = "truncate font-medium";
      title.textContent = categoryName(op);
      const meta = document.createElement("span");
      meta.className = "truncate text-xs text-ink-muted";
      const [y, m, d] = op.date.split("-").map(Number);
      meta.textContent = [dayFmt.format(new Date(y, m - 1, d)), op.note].filter(Boolean).join(" · ");
      text.append(title, meta);

      const amount = document.createElement("span");
      amount.className = `whitespace-nowrap font-semibold tabular-nums ${op.type === "income" ? "text-success" : ""}`;
      amount.textContent = `${op.type === "income" ? "+" : "−"}${money(op.amount)}`;

      const del = document.createElement("button");
      del.type = "button";
      del.className = "grid size-11 flex-none cursor-pointer place-items-center rounded-xl text-ink-muted transition hover:bg-danger/10 hover:text-danger";
      del.setAttribute("aria-label", `Видалити: ${categoryName(op)}, ${op.type === "income" ? "+" : "−"}${money(op.amount)}`);
      del.dataset.delete = op.id;
      del.append(svgIcon("trash-can"));

      li.append(badge, text, amount, del);
      el.list.append(li);
    }
    const n = sorted.length;
    el.count.textContent = `${n} ${plural(n, "запис", "записи", "записів")}`;
    // атрибут hidden не діє на елемент з класом flex (утиліта перебиває стиль [hidden]) — перемикаємо класи
    el.empty.classList.toggle("hidden", n > 0);
    el.empty.classList.toggle("flex", n === 0);
  }

  function render() {
    renderMonths();
    const monthOps = ops.filter((op) => monthOf(op.date) === selectedMonth);
    renderSummary(monthOps);
    renderList(monthOps);
    el.clear.disabled = ops.length === 0;
  }

  /* ---------- Події ---------- */
  form.addEventListener("change", (event) => {
    if (event.target.name === "op-type") {
      fillCategories();
      if (touched.has("category")) check("category", true);
    }
  });

  for (const [name, input] of Object.entries(inputs)) {
    // Поле стає «зміненим» після введення; помилка з’являється, коли користувач іде з такого поля,
    // а далі оновлюється під час введення. Просто пройти повз порожнє поле — не помилка
    // (інакше після «Додати» текст помилки під порожньою сумою зсував кнопки під курсором).
    input.addEventListener("input", () => {
      if (touched.has(name)) check(name, true);
      else input.dataset.dirty = "true";
    });
    input.addEventListener("blur", () => {
      if (input.dataset.dirty === "true") touched.add(name);
      if (touched.has(name)) check(name, true);
    });
    input.addEventListener("change", () => { touched.add(name); check(name, true); });
  }
  el.note.addEventListener("input", () => {
    el.noteCounter.textContent = `${el.note.value.length} / ${NOTE_MAX}`;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const results = {};
    let firstInvalid = null;
    for (const name of Object.keys(inputs)) {
      touched.add(name);
      results[name] = check(name, true);
      if (results[name].error && !firstInvalid) firstInvalid = inputs[name];
    }
    if (firstInvalid) {
      setStatus("Перевірте поля з помилками.", "warn");
      firstInvalid.focus();
      return;
    }
    if (ops.length >= MAX_OPS) {
      setStatus(`Досягнуто ліміту ${MAX_OPS} записів. Видаліть старі операції.`, "warn");
      return;
    }
    const op = {
      id: newId(),
      type: currentType(),
      category: results.category.value,
      amount: results.amount.value,
      date: results.date.value,
      note: results.note.value,
    };
    ops.push(op);
    saveOps();
    selectedMonth = monthOf(op.date);
    render();
    setStatus(`Додано: ${categoryName(op)}, ${op.type === "income" ? "+" : "−"}${money(op.amount)}.${storageOk ? "" : " Увага: без збереження після перезавантаження."}`);
    el.amount.value = "";
    el.note.value = "";
    el.noteCounter.textContent = `0 / ${NOTE_MAX}`;
    for (const name of ["amount", "note"]) {
      touched.delete(name);
      delete inputs[name].dataset.dirty;
    }
    el.amount.focus();
  });

  el.month.addEventListener("change", () => {
    if (/^\d{4}-\d{2}$/.test(el.month.value)) selectedMonth = el.month.value;
    render();
  });

  // Делегування: одна подія на весь список замість обробника на кожну кнопку
  el.list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete]");
    if (!button) return;
    const index = ops.findIndex((op) => op.id === button.dataset.delete);
    if (index === -1) return;
    const [removed] = ops.splice(index, 1);
    const nextButton = button.closest("li").nextElementSibling?.querySelector("[data-delete]")?.dataset.delete;
    saveOps();
    render();
    setStatus(`Видалено: ${categoryName(removed)}, ${money(removed.amount)}.`);
    const focusTarget = nextButton && el.list.querySelector(`[data-delete="${nextButton}"]`);
    (focusTarget || el.list.querySelector("[data-delete]") || el.listTitle).focus(); // фокус не губиться
  });

  el.clear.addEventListener("click", () => {
    if (ops.length === 0) return;
    if (!window.confirm(`Видалити всі ${ops.length} ${plural(ops.length, "запис", "записи", "записів")}? Цю дію не можна скасувати.`)) return;
    ops = [];
    saveOps();
    selectedMonth = monthOf(todayIso());
    render();
    setStatus("Усі записи видалено.");
  });

  el.demo.addEventListener("click", () => {
    const month = monthOf(todayIso());
    const today = Number(todayIso().slice(8, 10));
    const valid = demoMonth.filter((item) =>
      item && TYPES.has(item.type) && categories[item.type].has(item.category) &&
      Number.isFinite(item.amount) && item.amount > 0 && item.amount <= 1_000_000 &&
      Number.isInteger(item.day) && item.day >= 1 && item.day <= 31);
    if (valid.length === 0) {
      setStatus("Приклад недоступний.", "warn");
      return;
    }
    if (ops.some((op) => monthOf(op.date) === month) && !window.confirm("У цьому місяці вже є записи. Додати приклад до них?")) return;
    const room = MAX_OPS - ops.length;
    const added = valid.slice(0, room).map((item) => ({
      id: newId(),
      type: item.type,
      category: item.category,
      amount: Math.round(item.amount * 100),
      date: `${month}-${pad(Math.min(item.day, today))}`, // приклад не потрапляє в майбутнє
      note: typeof item.note === "string" ? item.note.slice(0, NOTE_MAX) : "",
    }));
    ops.push(...added);
    saveOps();
    selectedMonth = month;
    render();
    setStatus(`Додано ${added.length} ${plural(added.length, "операцію", "операції", "операцій")} з прикладу за поточний місяць.`);
  });

  /* ---------- Запуск ---------- */
  el.date.max = todayIso();
  el.date.value = todayIso();
  ops = loadOps();
  if (!storageOk) setStatus("Сховище браузера недоступне: записи не збережуться після перезавантаження.", "warn");
  render();

  async function init() {
    el.category.disabled = true;
    el.submit.disabled = true;
    el.demo.disabled = true;
    try {
      if (!window.PotikData) throw new Error("модуль даних не завантажився");
      const data = await window.PotikData.load();
      const toMap = (list) => new Map((Array.isArray(list) ? list : [])
        .filter((c) => c && typeof c.id === "string" && typeof c.name === "string")
        .map((c) => [c.id, c.name]));
      categories = { income: toMap(data.categories.income), expense: toMap(data.categories.expense) };
      if (categories.income.size === 0 || categories.expense.size === 0) throw new Error("немає категорій");
      demoMonth = Array.isArray(data.demoMonth) ? data.demoMonth : [];
      fillCategories();
      el.category.disabled = false;
      el.submit.disabled = false;
      el.demo.disabled = false;
      render(); // назви категорій у списку
    } catch (error) {
      el.category.replaceChildren(new Option("Категорії недоступні", ""));
      setStatus(`Не вдалося завантажити категорії (${error.message}).`, "warn");
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "ml-2 cursor-pointer font-semibold text-accent underline underline-offset-[3px]";
      retry.textContent = "Повторити";
      retry.addEventListener("click", init, { once: true });
      el.status.append(retry);
    }
  }
  init();
})();
