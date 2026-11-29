// Проверка состояния DOM после действий манифеста (без скриншота).
// node scripts/screenshots/verify.mjs 28-sidebar-expanded 25-family-detail ...
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ENTRIES } from "./manifest.mjs";
import { launchApp, gotoRoute, settle, clickTab, shot, OUT_DIR } from "./lib.mjs";
import fs from "node:fs";

const names = process.argv.slice(2);
const { app, page } = await launchApp();

for (const name of names) {
  const entry = ENTRIES.find((e) => e.name === name);
  if (!entry) { console.log(`нет entry: ${name}`); continue; }
  await gotoRoute(page, entry.route || "/");
  if (entry.tab) { await clickTab(page, entry.tab); await settle(page, 900); }
  if (entry.actions) await entry.actions(page);
  await settle(page, entry.settleMs ?? 700);

  const info = await page.evaluate(() => ({
    url: location.hash,
    title: document.title,
    dialogs: [...document.querySelectorAll('[role="dialog"], .MuiDialog-root, .MuiDrawer-root')].filter(e => e.getBoundingClientRect().width > 0).length,
    headings: [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(h => h.textContent.trim()).filter(Boolean).slice(0, 8),
    bodyText: document.body.innerText.slice(0, 400).replace(/\n+/g, " | "),
  }));
  console.log(`\n=== ${name} ===`);
  console.log("hash:", info.url, "| dialogs:", info.dialogs);
  console.log("headings:", info.headings.join(" ;; "));
  console.log("text:", info.bodyText.slice(0, 300));
}
await app.close();
