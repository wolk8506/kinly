// Общая логика «союза» двух людей (родители, супруги):
// собирает события «Брак»/«Развод», относящиеся к паре,
// дедуплицирует (одно событие может лежать в профилях обоих).

export const MARRIAGE_TYPES = new Set([
  "Брак",
  "Гражданский брак",
  "Религиозный брак",
]);
export const DIVORCE_TYPES = new Set(["Развод"]);

export function parseEventDate(str) {
  if (!str) return null;
  const [day, month, year] = str.split(".");
  return new Date(Number(year), Number(month) - 1, Number(day));
}

// Одно событие союза может быть заведено в профилях обоих
// супругов вручную — с разными описаниями/местами. Типа и даты
// достаточно, чтобы считать их одним событием.
export const dedupeKey = (ev) =>
  [ev.type, ev.date]
    .map((v) => (v || "").toString().trim().toLowerCase())
    .join("|");

const typeNameOf = (ev) =>
  typeof ev.type === "object" ? ev.type?.name : ev.type;

// Возвращает [{ ev, owner }] — ev.type уже нормализован в строку.
export function collectUnionEvents(personA, personB) {
  if (!personA || !personB) return [];
  const seen = new Set();
  const out = [];
  [personA, personB].forEach((owner) => {
    (owner.events || []).forEach((ev) => {
      const type = typeNameOf(ev);
      if (!MARRIAGE_TYPES.has(type) && !DIVORCE_TYPES.has(type)) return;
      // Владелец события считается участником неявно.
      const ids = new Set([
        String(owner.id),
        ...(ev.participants || []).map(String),
      ]);
      if (!ids.has(String(personA.id)) || !ids.has(String(personB.id)))
        return;
      // Ключ считаем по нормализованному типу: в одном профиле
      // type может быть объектом {name}, в другом — строкой.
      const normalized = { ...ev, type };
      const key = dedupeKey(normalized);
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ ev: normalized, owner });
    });
  });
  return out;
}

// Хронология: события без даты — в конце.
export function sortUnionEvents(events) {
  return [...events].sort((a, b) => {
    const da = parseEventDate(a.ev.date);
    const db = parseEventDate(b.ev.date);
    if (!da && !db) return 0;
    if (!da) return 1;
    if (!db) return -1;
    return da - db;
  });
}
