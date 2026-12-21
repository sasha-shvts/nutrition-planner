// Які продукти з комори піде в кожну страву меню: пояснення «чому ця страва».
import { createStock } from './stock.js';

/** Для кожного запису меню (у тому ж порядку): { atHome: [id], expiring: [id] } */
export function pantryUsage(entries, dishesById, ingredientsById, pantry, startDate) {
  const stock = createStock(pantry, startDate);
  const result = entries.map(() => ({ atHome: [], expiring: [] }));
  // Запас дістається стравам за порядком днів
  const order = entries.map((_, index) => index).sort((a, b) => entries[a].day - entries[b].day);

  for (const index of order) {
    const { day, dishId, cooked } = entries[index];
    if (cooked) continue;
    for (const { ingredientId, grams } of dishesById.get(dishId).items) {
      if (ingredientsById.get(ingredientId).packPrice === 0) continue;
      const { expiresSoon } = stock.get(ingredientId, day);
      if (stock.take(ingredientId, grams, day) === grams) continue;
      result[index][expiresSoon ? 'expiring' : 'atHome'].push(ingredientId);
    }
  }
  return result;
}
