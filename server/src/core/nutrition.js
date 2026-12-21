// Поживність страви: значення інгредієнтів задані на 100 г.
export function dishNutrition(dish, ingredientsById) {
  const total = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
  for (const { ingredientId, grams } of dish.items) {
    const ingredient = ingredientsById.get(ingredientId);
    for (const key of Object.keys(total)) total[key] += (ingredient[key] * grams) / 100;
  }
  return total;
}
