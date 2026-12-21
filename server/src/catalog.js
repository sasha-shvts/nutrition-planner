// Завантажує довідник інгредієнтів і страв у вигляді, який розуміє алгоритм.
import { dishNutrition } from './core/nutrition.js';
import { bannedIngredients, checkDish } from './core/safety.js';

export async function loadCatalog(db) {
  const [ingredients, parts, dishes, items] = await Promise.all([
    db.query(
      `SELECT id, name, allergens, composition_known AS "compositionKnown",
              kcal::float8, protein::float8, fat::float8, carbs::float8,
              pack_grams AS "packGrams", pack_price::float8 AS "packPrice"
       FROM ingredients`,
    ),
    db.query('SELECT parent_id, child_id FROM ingredient_parts ORDER BY child_id'),
    db.query('SELECT id, name, meal_types AS "mealTypes", steps FROM dishes ORDER BY id'),
    db.query('SELECT dish_id, ingredient_id, grams FROM dish_items ORDER BY ingredient_id'),
  ]);

  const ingredientsById = new Map(ingredients.rows.map((i) => [i.id, { ...i, partIds: [] }]));
  for (const p of parts.rows) ingredientsById.get(p.parent_id).partIds.push(p.child_id);

  const dishesById = new Map(dishes.rows.map((d) => [d.id, { ...d, items: [] }]));
  for (const i of items.rows) {
    dishesById.get(i.dish_id).items.push({ ingredientId: i.ingredient_id, grams: i.grams });
  }

  return { ingredientsById, dishesById };
}

/** Страва у вигляді для інтерфейсу: склад, поживність і перевірка безпеки */
export function describeDish(dish, ingredientsById, profile) {
  const nutrition = dishNutrition(dish, ingredientsById);
  return {
    id: dish.id,
    name: dish.name,
    mealTypes: dish.mealTypes,
    steps: dish.steps,
    portion: dish.portion ?? 1,
    items: dish.items.map((i) => ({ name: ingredientsById.get(i.ingredientId).name, grams: i.grams })),
    nutrition: Object.fromEntries(
      Object.entries(nutrition).map(([key, value]) => [key, Math.round(value)]),
    ),
    ...checkDish(dish, ingredientsById, profile.allergens, bannedIngredients(profile, ingredientsById)),
  };
}
