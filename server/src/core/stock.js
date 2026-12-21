// Запаси в коморі. Дати передаються рядками РРРР-ММ-ДД.
const SOON_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

const daysUntil = (date, today) =>
  date ? (Date.parse(date) - Date.parse(today)) / DAY_MS : Infinity;

/**
 * Віртуальна копія комори: з неї «списують» продукти, не змінюючи справжніх даних.
 * Прострочене на день приготування (day днів від сьогодні) не використовується.
 */
export function createStock(pantry, today) {
  const lots = pantry
    .map((p) => ({ id: p.ingredientId, grams: p.grams, daysLeft: daysUntil(p.expiresAt, today) }))
    .filter((lot) => lot.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft); // спершу те, що псується раніше

  const usable = (id, day) => lots.filter((l) => l.id === id && l.grams > 0 && l.daysLeft >= day);

  return {
    get(id, day = 0) {
      const found = usable(id, day);
      return {
        grams: found.reduce((sum, l) => sum + l.grams, 0),
        expiresSoon: found.some((l) => l.daysLeft - day <= SOON_DAYS),
      };
    },
    /** Списує продукт і повертає, скільки грамів бракує */
    take(id, grams, day = 0) {
      let left = grams;
      for (const lot of usable(id, day)) {
        const used = Math.min(lot.grams, left);
        lot.grams -= used;
        left -= used;
      }
      return left;
    },
  };
}
