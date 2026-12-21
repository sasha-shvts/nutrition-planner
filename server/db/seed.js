import { readFile } from 'node:fs/promises';
import { dishes, ingredients } from './data.js';

export async function applySchema(db) {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  // PGlite (у тестах) виконує кілька команд через exec, pg через query
  await (db.exec ? db.exec(sql) : db.query(sql));
}

// Повторний запуск оновлює дані, а не дублює їх
export async function seedDatabase(db) {
  await db.query('BEGIN');
  try {
    const ingredientIds = new Map();
    for (const i of ingredients) {
      const { rows } = await db.query(
        `INSERT INTO ingredients
           (name, allergens, composition_known, kcal, protein, fat, carbs, pack_grams, pack_price)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (name) DO UPDATE SET
           allergens = EXCLUDED.allergens, composition_known = EXCLUDED.composition_known,
           kcal = EXCLUDED.kcal, protein = EXCLUDED.protein, fat = EXCLUDED.fat,
           carbs = EXCLUDED.carbs, pack_grams = EXCLUDED.pack_grams,
           pack_price = EXCLUDED.pack_price
         RETURNING id`,
        [i.name, i.allergens, i.compositionKnown, i.kcal, i.protein, i.fat, i.carbs,
          i.packGrams, i.packPrice],
      );
      ingredientIds.set(i.name, rows[0].id);
    }

    for (const i of ingredients) {
      const parentId = ingredientIds.get(i.name);
      await db.query('DELETE FROM ingredient_parts WHERE parent_id = $1', [parentId]);
      for (const part of i.parts) {
        await db.query('INSERT INTO ingredient_parts (parent_id, child_id) VALUES ($1, $2)', [
          parentId,
          ingredientIds.get(part),
        ]);
      }
    }

    for (const d of dishes) {
      const { rows } = await db.query(
        `INSERT INTO dishes (name, meal_types, steps) VALUES ($1, $2, $3)
         ON CONFLICT (name) DO UPDATE SET
           meal_types = EXCLUDED.meal_types, steps = EXCLUDED.steps
         RETURNING id`,
        [d.name, d.mealTypes, d.steps],
      );
      await db.query('DELETE FROM dish_items WHERE dish_id = $1', [rows[0].id]);
      for (const item of d.items) {
        await db.query(
          'INSERT INTO dish_items (dish_id, ingredient_id, grams, optional) VALUES ($1, $2, $3, $4)',
          [rows[0].id, ingredientIds.get(item.ingredient), item.grams, item.optional],
        );
      }
    }
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}
