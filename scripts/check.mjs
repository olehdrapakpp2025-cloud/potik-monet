// ЛР №12: перевірки перед деплоєм (запускаються в GitHub Actions і локально: npm test).
// Падіння будь-якої перевірки повертає код 1 — і конвеєр не дійде до деплою.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

let failed = 0;
const ok = (msg) => console.log(`✓ ${msg}`);
const fail = (msg) => { console.error(`✗ ${msg}`); failed++; };

// 1. Обов'язкові файли сайту
const pages = readdirSync(".").filter((f) => f.endsWith(".html"));
for (const f of ["index.html", "budget.html", "goal.html", "about.html", "contacts.html", "data/data.json", "css/tailwind.css", "css/custom.css", "assets/icons/icons.svg", "robots.txt", "sitemap.xml"]) {
  existsSync(f) ? ok(`є ${f}`) : fail(`немає ${f}`);
}

// 2. JSON-файли коректні
const jsonFiles = ["package.json", "vercel.json", ...(existsSync("data") ? readdirSync("data").filter((f) => f.endsWith(".json")).map((f) => `data/${f}`) : [])];
for (const f of jsonFiles) {
  try { JSON.parse(readFileSync(f, "utf8")); ok(`JSON ${f}`); } catch (e) { fail(`JSON ${f}: ${e.message}`); }
}

// 3. Синтаксис JavaScript
for (const f of readdirSync("js").filter((f) => f.endsWith(".js"))) {
  try { execFileSync(process.execPath, ["--check", `js/${f}`]); ok(`синтаксис js/${f}`); } catch { fail(`синтаксична помилка в js/${f}`); }
}

// 4. Кожна сторінка: <title>, meta description, canonical, lang, один <h1>, стилі зі збірки (не Play CDN)
for (const f of pages) {
  const html = readFileSync(f, "utf8");
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  const checks = [
    [/<html lang="uk"/.test(html), "lang=uk"],
    [/<title>[^<]{10,}<\/title>/.test(html), "title"],
    [/<meta\s+name="description"/.test(html), "meta description"],
    [/<link rel="canonical"/.test(html), "canonical"],
    [h1 === 1, `один h1 (знайдено ${h1})`],
    [!html.includes("cdn.tailwindcss.com"), "без Tailwind Play CDN"],
    [!/<script[^>]+src="https?:\/\/(?![^"]*integrity)[^"]*"(?![^>]*integrity)/.test(html), "CDN-скрипти з SRI"],
    [/<meta property="og:image" content="https:\/\//.test(html), "og:image з абсолютною адресою"],
    [/id="theme-toggle"/.test(html), "перемикач теми"],
  ];
  for (const [pass, name] of checks) pass ? ok(`${f}: ${name}`) : fail(`${f}: ${name}`);
}

console.log(failed ? `\n${failed} перевірок не пройдено` : "\nУсі перевірки пройдено");
process.exit(failed ? 1 : 0);
