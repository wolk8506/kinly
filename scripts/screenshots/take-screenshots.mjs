// Съёмка скриншотов для USER_GUIDE.md.
// Запускает Electron на моковой библиотеке, проходит по манифесту
// и складывает webp в scripts/screenshots/out/.
//
// Использование:
//   node scripts/screenshots/take-screenshots.mjs [--only 01,05] [--list]
//   node scripts/screenshots/take-screenshots.mjs --fresh-data
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ENTRIES } from "./manifest.mjs";
import {
  ROOT,
  DATA_DIR,
  OUT_DIR,
  launchApp,
  gotoRoute,
  settle,
  clickTab,
  shot,
} from "./lib.mjs";

const args = process.argv.slice(2);
const onlyArg = args.indexOf("--only");
const only = onlyArg > -1 ? args[onlyArg + 1].split(",") : null;
const list = args.includes("--list");
const freshData = args.includes("--fresh-data");

if (list) {
  for (const e of ENTRIES) console.log(`${e.skip ? "SKIP" : "    "} ${e.name}`);
  process.exit(0);
}

// Моковая библиотека: генерируем make-mock-library при первом запуске.
const marker = path.join(DATA_DIR, "MOCK_README.txt");
if (freshData && fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(marker)) {
  console.log("Генерирую моковую библиотеку…");
  const res = spawnSync(
    process.execPath,
    [
      path.join(ROOT, "scripts/make-mock-library/make-mock-library.mjs"),
      "--out",
      DATA_DIR,
      "--seed",
      "20261101",
    ],
    { stdio: "inherit" },
  );
  if (res.status !== 0) process.exit(res.status ?? 1);
}
fs.mkdirSync(OUT_DIR, { recursive: true });

const { app, page } = await launchApp();
const results = [];

for (const entry of ENTRIES) {
  if (only && !only.some((o) => entry.name.startsWith(o))) continue;
  if (entry.skip) {
    console.log(`— ${entry.name}: пропуск (${entry.skip})`);
    results.push([entry.name, "skip"]);
    continue;
  }
  const t0 = Date.now();
  try {
    await gotoRoute(page, entry.route || "/");
    if (entry.tab) {
      await clickTab(page, entry.tab);
      await settle(page, 900);
    }
    if (entry.actions) await entry.actions(page);
    await settle(page, entry.settleMs ?? 700);
    const out = await shot(page, entry.name);
    const kb = Math.round(fs.statSync(out).size / 1024);
    console.log(`✓ ${entry.name} → ${path.relative(ROOT, out)} (${kb} КБ)`);
    results.push([entry.name, "ok"]);
  } catch (err) {
    console.log(`✗ ${entry.name}: ${err.message.split("\n")[0]}`);
    results.push([entry.name, `FAIL: ${err.message.split("\n")[0]}`]);
    // Скриншот состояния при ошибке — для отладки.
    try {
      await shot(page, `${entry.name}__error`);
    } catch {}
  }
  console.log(`   ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

await app.close();

const fails = results.filter(([, s]) => s !== "ok" && s !== "skip");
console.log(`\nГотово: ${results.filter(([, s]) => s === "ok").length} ок, ${fails.length} ошибок, ${results.filter(([, s]) => s === "skip").length} пропущено`);
if (fails.length) process.exit(1);
