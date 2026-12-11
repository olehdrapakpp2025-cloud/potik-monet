// ЛР №12: замість повного Font Awesome (CSS 19 КБ + 2 шрифти, 98% стилів не використовувались)
// збираємо SVG-спрайт лише з потрібних іконок. Іконки — Font Awesome Free 6.6.0, ліцензія CC BY 4.0.
// Запуск: npm run build:icons → assets/icons/icons.svg
import { writeFileSync } from "node:fs";
import * as solid from "@fortawesome/free-solid-svg-icons";
import * as regular from "@fortawesome/free-regular-svg-icons";

const ICONS = [
  ["solid", "faStar"], ["regular", "faStar", "star-regular"],
  ["solid", "faMagnifyingGlassPlus"], ["solid", "faCircleCheck"], ["solid", "faArrowRight"],
  ["solid", "faArrowLeft"], ["solid", "faCircleExclamation"], ["solid", "faWandMagicSparkles"],
  ["solid", "faSliders"], ["solid", "faShieldHalved"], ["solid", "faPaperPlane"], ["solid", "faFlag"],
  ["solid", "faCircleInfo"], ["solid", "faCheck"], ["solid", "faChartPie"], ["solid", "faCalculator"],
  ["regular", "faCalendar", "calendar"],
  // для самостійної роботи: тема, бюджет, меню
  ["solid", "faMoon"], ["solid", "faSun"], ["solid", "faTrashCan"], ["solid", "faPlus"],
  ["solid", "faWallet"], ["solid", "faRotateRight"], ["solid", "faArrowTrendUp"], ["solid", "faArrowTrendDown"],
];

const symbols = ICONS.map(([set, name, id]) => {
  const def = (set === "solid" ? solid : regular)[name];
  if (!def) throw new Error(`Немає іконки ${set}/${name}`);
  const [w, h, , , path] = def.icon;
  const symbolId = id || def.iconName;
  const d = Array.isArray(path) ? path.join(" ") : path;
  return `  <symbol id="${symbolId}" viewBox="0 0 ${w} ${h}"><path d="${d}"/></symbol>`;
});

const sprite = `<svg xmlns="http://www.w3.org/2000/svg">
  <!-- Font Awesome Free 6.6.0 by @fontawesome — https://fontawesome.com/license/free (Icons: CC BY 4.0) -->
${symbols.join("\n")}
</svg>
`;
writeFileSync("assets/icons/icons.svg", sprite);
console.log(`icons.svg: ${symbols.length} іконок, ${sprite.length} байт`);
