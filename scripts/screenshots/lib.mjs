// Общие помощники для съёмки скриншотов приложения Kinly.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { _electron as electron } from "playwright-core";
import electronPath from "electron";
import sharp from "sharp";

export const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
export const DATA_DIR = path.join(ROOT, "scripts/screenshots/.data/library");
export const OUT_DIR = path.join(ROOT, "scripts/screenshots/out");

export async function launchApp() {
  const env = { ...process.env, GENEALOGY_TEST_ROOT: DATA_DIR };
  delete env.ELECTRON_RUN_AS_NODE;
  const app = await electron.launch({
    executablePath: electronPath,
    args: ["."],
    cwd: ROOT,
    env,
  });
  const page = await app.firstWindow();
  await page.waitForLoadState("domcontentloaded");
  return { app, page };
}

// Переход на hash-роут с перезагрузкой — гарантированно чистое состояние
// (hash-навигация в HashRouter не перезагружает документ, состояние React
// и открытые диалоги сохранялись бы между скриншотами).
export async function gotoRoute(page, route) {
  const base = page.url().split("#")[0];
  const hash = `#${route}`;
  const onRoute = (url) => url.hash === hash;
  await page.goto(`${base}${hash}`, { waitUntil: "domcontentloaded" });
  // Hash-навигация в том же документе может не успеть примениться до reload —
  // ждём, пока URL реально содержит нужный хэш.
  await page.waitForURL(onRoute, { timeout: 10000 }).catch(() => {});
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForURL(onRoute, { timeout: 10000 }).catch(() => {});
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(1200);
}

export async function settle(page, ms = 600) {
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(ms);
}

// Клик по доступному имени (aria-label/tooltip/title/текст).
export async function clickName(page, name, { exact = true, timeout = 8000 } = {}) {
  const btn = page.getByRole("button", {
    name,
    exact: typeof name === "string" ? exact : false,
  });
  if (await btn.count()) {
    await btn.first().click({ timeout });
    return;
  }
  await page.getByText(name, { exact }).first().click({ timeout });
}

// Клик по карточке семьи в каталоге (имя вида «X и Y»).
export async function clickFamilyCard(page) {
  const card = page
    .locator("div[role='button']")
    .filter({ hasText: " и " })
    .first();
  await card.waitFor({ state: "visible", timeout: 20000 });
  await card.click({ timeout: 10000 });
}

export async function clickTab(page, name) {
  await clickName(page, name);
}

// Скриншот окна → webp в OUT_DIR.
export async function shot(page, name, { quality = 88 } = {}) {
  const png = await page.screenshot({ type: "png" });
  const out = path.join(OUT_DIR, `${name}.webp`);
  await sharp(png).webp({ quality }).toFile(out);
  return out;
}

// Прокрутить контент к элементу с текстом (внутренний скролл страницы).
export async function scrollToText(page, text) {
  await page.evaluate((t) => {
    const els = [...document.querySelectorAll("*")];
    const el = els.find(
      (e) => e.children.length === 0 && e.textContent?.includes(t),
    );
    el?.scrollIntoView({ block: "center", behavior: "instant" });
  }, text);
  await page.waitForTimeout(400);
}
