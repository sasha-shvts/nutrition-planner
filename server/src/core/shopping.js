// Список покупок: потреба меню мінус запаси, округлена до цілих упаковок.
import { createStock } from './stock.js';

export function shoppingList(entries, dishesById, ingredientsById, pantry, today) {
  const stock = createStock(pantry, today);
  const missing = new Map();

  // Приготоване вже зʼїли: його продукти не потрібні
  const planned = entries.filter((e) => !e.cooked).sort((a, b) => a.day - b.day);
  for (const { day, dishId } of planned) {
    for (const { ingredientId, grams } of dishesById.get(dishId).items) {
      if (ingredientsById.get(ingredientId).packPrice === 0) continue;
      const lack = stock.take(ingredientId, grams, day);
      if (lack > 0) missing.set(ingredientId, (missing.get(ingredientId) ?? 0) + lack);
    }
  }

  const items = [...missing].map(([ingredientId, neededGrams]) => {
    const { packGrams, packPrice } = ingredientsById.get(ingredientId);
    const packs = Math.ceil(neededGrams / packGrams);
    return { ingredientId, neededGrams, packs, cost: packs * packPrice };
  });

  return { items, total: items.reduce((sum, item) => sum + item.cost, 0) };
}
