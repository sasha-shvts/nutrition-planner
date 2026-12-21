// Запаси в коморі. Дати передаються рядками РРРР-ММ-ДД.
const SOON_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

/** @returns {Map<number, {grams: number, expiresSoon: boolean}>} без прострочених продуктів */
export function availableStock(pantry, today) {
  const stock = new Map();
  for (const { ingredientId, grams, expiresAt } of pantry) {
    const daysLeft = expiresAt ? (Date.parse(expiresAt) - Date.parse(today)) / DAY_MS : Infinity;
    if (daysLeft < 0) continue;

    const current = stock.get(ingredientId) ?? { grams: 0, expiresSoon: false };
    stock.set(ingredientId, {
      grams: current.grams + grams,
      expiresSoon: current.expiresSoon || daysLeft <= SOON_DAYS,
    });
  }
  return stock;
}
