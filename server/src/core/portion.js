// Коефіцієнт порції: збільшує або зменшує страву під норму калорій на один прийом їжі.
import { dishNutrition } from './nutrition.js';

const STEP = 0.25;
const MIN_PORTION = 0.75;
const MAX_PORTION = 2;

export function portionFor(kcal, targetKcal) {
  if (kcal <= 0) return 1;
  const rounded = Math.round(targetKcal / kcal / STEP) * STEP;
  return Math.min(MAX_PORTION, Math.max(MIN_PORTION, rounded));
}

/** Копія страви з перерахованими грамами та полем portion */
export function portionDish(dish, ingredientsById, { dailyKcal, mealsPerDay }) {
  const portion = portionFor(dishNutrition(dish, ingredientsById).kcal, dailyKcal / mealsPerDay);
  return {
    ...dish,
    portion,
    items: dish.items.map((i) => ({ ...i, grams: Math.round(i.grams * portion) })),
  };
}
