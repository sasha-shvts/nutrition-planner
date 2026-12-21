// Що з продуктів страви вже є в коморі.
/**
 * items: [{name, grams}] зі складу страви.
 * @returns {{have: number, missing: string[]}} скільки продуктів вистачає і яких бракує
 */
export function pantryMatch(items, pantry, today) {
  const stock = new Map();
  for (const { name, grams, expiresAt } of pantry) {
    if (expiresAt && expiresAt < today) continue;
    stock.set(name, (stock.get(name) ?? 0) + grams);
  }
  // Воду не купують і в коморі не тримають
  const needed = items.filter((i) => i.name !== 'Вода');
  const missing = needed.filter((i) => (stock.get(i.name) ?? 0) < i.grams).map((i) => i.name);
  return { have: needed.length - missing.length, missing };
}
