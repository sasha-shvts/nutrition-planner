// Оцінка страви: кожна складова від 0 до 1, total — їх зважена сума.
import { dishNutrition } from './nutrition.js';
import { availableStock } from './stock.js';

export const WEIGHTS = { nutrition: 0.35, pantry: 0.3, cost: 0.2, variety: 0.15 };

export function scoreDish(dish, { ingredientsById, pantry, profile, timesUsed, today }) {
  const stock = availableStock(pantry, today);

  // Наскільки калорійність близька до цільової на один прийом їжі
  const target = profile.dailyKcal / profile.mealsPerDay;
  const { kcal } = dishNutrition(dish, ingredientsById);
  const nutrition = Math.max(0, 1 - Math.abs(kcal - target) / target);

  let weightedNeed = 0;
  let weightedCovered = 0;
  let missingCost = 0;
  for (const { ingredientId, grams } of dish.items) {
    const { packPrice, packGrams } = ingredientsById.get(ingredientId);
    if (packPrice === 0) continue; // воду не купують і не зберігають

    const available = stock.get(ingredientId);
    const covered = Math.min(grams, available?.grams ?? 0);
    const weight = available?.expiresSoon ? 2 : 1;
    weightedNeed += weight * grams;
    weightedCovered += weight * covered;
    missingCost += ((grams - covered) * packPrice) / packGrams;
  }

  const mealBudget = profile.weeklyBudget / (7 * profile.mealsPerDay);
  const parts = {
    nutrition,
    pantry: weightedNeed === 0 ? 0 : weightedCovered / weightedNeed,
    cost: Math.max(0, 1 - missingCost / mealBudget),
    variety: 1 / (1 + timesUsed),
  };
  const total = Object.entries(WEIGHTS).reduce((sum, [key, w]) => sum + w * parts[key], 0);

  return { total, ...parts };
}
