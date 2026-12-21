// Списання продуктів із комори, коли страву приготували.
/**
 * @returns {{changes: {id: number, grams: number}[], used: {ingredientId: number, grams: number}[]}}
 * changes: новий залишок у записах комори; used: скільки насправді списано.
 */
export function consumePantry(pantry, items, today) {
  // Спершу те, що псується раніше; продукти без терміну останніми
  const lots = pantry
    .filter((p) => !p.expiresAt || p.expiresAt >= today)
    .sort((a, b) => (a.expiresAt ?? '9999').localeCompare(b.expiresAt ?? '9999'));
  const changes = [];
  const used = [];

  for (const { ingredientId, grams } of items) {
    let left = grams;
    for (const lot of lots) {
      if (lot.ingredientId !== ingredientId || left === 0) continue;
      const taken = Math.min(lot.grams, left);
      left -= taken;
      changes.push({ id: lot.id, grams: lot.grams - taken });
    }
    if (left < grams) used.push({ ingredientId, grams: grams - left });
  }
  return { changes, used };
}
