// Отладочный запуск приложения для исследования DOM.
// Использование: node scripts/screenshots/probe.mjs [hashRoute] [--click "selector"]
import path from "node:path";
import { fileURLToPath } from "node:url";
import { _electron as electron } from "playwright-core";
import electronPath from "electron";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const dataDir = path.join(root, "scripts/screenshots/.data/library");

const route = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "/";
const clickArg = process.argv.indexOf("--click");
const clickSel = clickArg > -1 ? process.argv[clickArg + 1] : null;

const env = { ...process.env, GENEALOGY_TEST_ROOT: dataDir };
delete env.ELECTRON_RUN_AS_NODE;

const app = await electron.launch({
  executablePath: electronPath,
  args: ["."],
  cwd: root,
  env,
});
const win = await app.firstWindow();
await win.waitForLoadState("domcontentloaded");
await win.waitForTimeout(2500);

if (route !== "/") {
  await win.evaluate((r) => { location.hash = "#" + r; }, route);
  await win.waitForTimeout(1500);
}
if (clickSel) {
  await win.locator(clickSel).first().click({ timeout: 5000 });
  await win.waitForTimeout(1200);
}

// Дамп: кнопки, ссылки, заголовки, поля ввода
const dump = await win.evaluate(() => {
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const items = [];
  document.querySelectorAll("button, a, [role='tab'], [role='button'], input, select, textarea").forEach((el) => {
    if (!vis(el)) return;
    const label =
      el.getAttribute("aria-label") ||
      el.getAttribute("title") ||
      el.textContent?.trim().slice(0, 60) ||
      el.getAttribute("placeholder") ||
      "";
    items.push(`${el.tagName.toLowerCase()}${el.getAttribute("role") ? `[${el.getAttribute("role")}]` : ""} :: ${label} :: ${el.className?.toString().slice(0, 50)}`);
  });
  return items.slice(0, 200);
});
console.log(dump.join("\n"));
await app.close();
