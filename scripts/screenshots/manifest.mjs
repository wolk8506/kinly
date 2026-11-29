// Манифест скриншотов USER_GUIDE.
// name — имя файла в public/guide (NN-name.webp).
// route — hash-роут приложения; actions — действия после перехода.
import {
  gotoRoute,
  settle,
  clickName,
  clickTab,
  clickFamilyCard,
  scrollToText,
} from "./lib.mjs";

export const ENTRIES = [
  { name: "01-people", route: "/" },
  { name: "02-person", route: "/person/50001" },
  { name: "03-person-photos", route: "/person/40001", tab: "Фотоальбом" },
  { name: "04-global-photos", route: "/globalPhotoGallery" },
  {
    name: "05-photo-panel",
    route: "/globalPhotoGallery",
    actions: async (page) => {
      // Одиночный клик выделяет фото; кнопка «i» появляется при наведении.
      const cell = page.locator("[data-photo-cell]").first();
      await cell.waitFor({ state: "visible", timeout: 20000 });
      await cell.click();
      await settle(page, 600);
      await cell.hover();
      await settle(page, 300);
      // Кнопки внутри Card ячейки: [0] — CardActionArea (вся карточка),
      // затем Скачать, «i», (Удалить). У MUI-иконок нет data-testid,
      // поэтому берём третью по счёту.
      const infoBtn = cell.locator("button").nth(2);
      await infoBtn.waitFor({ state: "attached", timeout: 8000 });
      await infoBtn.click();
      await settle(page, 1200);
    },
  },
  { name: "06-timeline", route: "/timeline" },
  {
    name: "07-map",
    route: "/map",
    settleMs: 3500, // тайлы и маркеры Leaflet
  },
  { name: "08-settings", route: "/settings?section=home" },
  { name: "09-about", route: "/settings?section=about" },
  {
    name: "10-terminology",
    route: "/",
    actions: async (page) => {
      await clickName(page, "Открыть боковое меню");
      await settle(page, 800);
      // Правая панель инспектора: вкладки — div[title=...]; в DOM может быть
      // скрытый дубль, поэтому работаем только с видимыми.
      const statsTab = page.locator('div[title="Статистика"]:visible');
      if (!(await statsTab.first().isVisible().catch(() => false))) {
        await clickName(page, "Правая панель").catch(() => {});
        await settle(page, 600);
      }
      // Увести курсор: тултип кнопки «Правая панель» перехватывает клики.
      await page.mouse.move(0, 0);
      await settle(page, 300);
      await statsTab.first().click();
      await settle(page, 800);
    },
  },
  {
    name: "11-navigation",
    route: "/",
    actions: async (page) => {
      await clickName(page, "Открыть боковое меню");
      await settle(page, 800);
      const relTab = page.locator('div[title="Связи"]:visible');
      if (!(await relTab.first().isVisible().catch(() => false))) {
        await clickName(page, "Правая панель").catch(() => {});
        await settle(page, 600);
      }
      await page.mouse.move(0, 0);
      await settle(page, 300);
      await relTab.first().click();
      await settle(page, 800);
    },
  },
  {
    name: "12-add-person",
    route: "/",
    actions: async (page) => {
      await clickName(page, "Добавить человека");
      await page.waitForSelector("text=Добавить", { timeout: 5000 }).catch(() => {});
      await settle(page, 800);
    },
  },
  {
    name: "13-photo-add-edit",
    route: "/globalPhotoGallery",
    actions: async (page) => {
      await clickName(page, "Добавить фото");
      await settle(page, 1000);
    },
  },
  { name: "14-external-directory", route: "/external" },
  {
    name: "15-event-participants",
    route: "/person/50001",
    actions: async (page) => {
      await page.getByRole("button", { name: "Добавить событие" }).waitFor({ state: "visible", timeout: 20000 });
      await clickName(page, "Добавить событие");
      await settle(page, 1000);
      await scrollToText(page, "Участник");
    },
  },
  { name: "16-trash", route: "/trash" },
  { name: "17-storage-paths", route: "/settings?section=storage" },
  {
    name: "18-backup-import-export",
    route: "/settings?section=storage",
    actions: async (page) => {
      await scrollToText(page, "Экспорт данных");
    },
  },
  {
    name: "19-media-maintenance",
    route: "/settings?section=photos",
    actions: async (page) => {
      await scrollToText(page, "Обслуживание БД");
      await page.getByText("Обслуживание БД").first().click();
      await settle(page, 1200);
    },
  },
  { name: "20-face-recognition", route: "/settings?section=faces" },
  { name: "21-danger-zone", route: "/settings?section=danger" },
  {
    name: "22-disk-structure",
    skip: "скриншот Finder/проводника — делается вручную",
  },
  { name: "23-hotkeys", route: "/" },
  { name: "24-families-catalog", route: "/families" },
  {
    name: "25-family-detail",
    route: "/families",
    actions: async (page) => {
      await clickFamilyCard(page);
      await page.waitForURL(/\/families\//, { timeout: 8000 });
      await settle(page, 1500);
      // Правая панель открыта, выбрана вкладка «Человек».
      await page
        .locator("div[role='button']")
        .filter({ hasText: "Пелагея" })
        .first()
        .click({ timeout: 8000 })
        .catch(() => {});
      await settle(page, 600);
      await page.locator('div[title="Человек"]').first().click().catch(() => {});
      await settle(page, 800);
    },
  },
  {
    name: "26-family-panel",
    route: "/families",
    actions: async (page) => {
      await clickFamilyCard(page);
      await page.waitForURL(/\/families\//, { timeout: 8000 });
      await settle(page, 1500);
      // Панель открыта по умолчанию — выбираем человека в схеме для PersonSummary.
      await page
        .locator("div[role='button']")
        .filter({ hasText: "Пелагея" })
        .first()
        .click({ timeout: 8000 })
        .catch(() => {});
      await settle(page, 600);
      await page.locator('div[title="Семья"]').first().click().catch(() => {});
      await settle(page, 800);
    },
  },
  {
    name: "27-tags-dialog",
    route: "/",
    actions: async (page) => {
      await clickName(page, "Метки человека");
      await page.waitForSelector("text=Метки человека", { timeout: 5000 }).catch(() => {});
      await settle(page, 800);
    },
  },
  {
    name: "28-sidebar-expanded",
    route: "/",
    actions: async (page) => {
      await clickName(page, "Открыть боковое меню");
      await settle(page, 900);
    },
  },
  { name: "29-sidebar-collapsed", route: "/" },
  { name: "30-settings-sections", route: "/settings?section=general" },
  { name: "31-storage-statistics", route: "/settings?section=statistics" },
  {
    name: "32-person-siblings",
    route: "/person/50001",
    actions: async (page) => {
      const btn = page.getByRole("button", { name: /брат.*сестр/i });
      await btn.waitFor({ state: "visible", timeout: 20000 });
      await btn.click();
      await settle(page, 900);
    },
  },
  {
    name: "33-person-edit",
    route: "/person/50001",
    actions: async (page) => {
      await page.getByRole("button", { name: "Редактировать профиль" }).waitFor({ state: "visible", timeout: 20000 });
      await clickName(page, "Редактировать профиль");
      await settle(page, 1200);
    },
  },
  {
    name: "34-person-event",
    route: "/person/50001",
    actions: async (page) => {
      await page.getByRole("button", { name: "Добавить событие" }).waitFor({ state: "visible", timeout: 20000 });
      await clickName(page, "Добавить событие");
      await settle(page, 1200);
    },
  },
  {
    name: "35-person-fact",
    route: "/person/50001",
    actions: async (page) => {
      await page.getByRole("button", { name: "Добавить факт" }).waitFor({ state: "visible", timeout: 20000 });
      await clickName(page, "Добавить факт");
      await settle(page, 1200);
    },
  },
  {
    name: "36-person-bio",
    route: "/person/50001",
    actions: async (page) => {
      await clickTab(page, "Биография");
      await settle(page, 1200);
    },
  },
  {
    name: "37-person-bio-edit",
    route: "/person/50001",
    actions: async (page) => {
      await clickTab(page, "Биография");
      await settle(page, 1200);
      await clickName(page, "Править биографию");
      await settle(page, 1200);
      await clickName(page, "Формат текста");
      await settle(page, 800);
    },
  },
  {
    name: "38-person-files",
    route: "/person/50001",
    actions: async (page) => {
      await clickTab(page, "Файлы");
      await settle(page, 1200);
    },
  },
];
