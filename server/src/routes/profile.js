import { Router } from 'express';
import { ALLERGENS } from '../../db/data.js';
import { check, isIntInRange } from '../validate.js';

export async function loadProfile(db, userId) {
  const { rows } = await db.query(
    `SELECT allergens, daily_kcal AS "dailyKcal", daily_carb_limit AS "dailyCarbLimit",
            meals_per_day AS "mealsPerDay", weekly_budget::float8 AS "weeklyBudget"
     FROM profiles WHERE user_id = $1`,
    [userId],
  );
  return rows[0];
}

export function profileRouter(db) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await loadProfile(db, req.userId));
  });

  router.put('/', async (req, res) => {
    const { allergens, dailyKcal, dailyCarbLimit, mealsPerDay, weeklyBudget } = req.body ?? {};
    check(
      Array.isArray(allergens) && allergens.every((a) => ALLERGENS.includes(a)),
      'Невідомий алерген',
    );
    check(isIntInRange(dailyKcal, 1000, 6000), 'Калорії за день: від 1000 до 6000');
    check(
      dailyCarbLimit === null || isIntInRange(dailyCarbLimit, 1, 1000),
      'Ліміт вуглеводів: від 1 до 1000 г або порожньо',
    );
    check(mealsPerDay === 3 || mealsPerDay === 4, 'Прийомів їжі має бути 3 або 4');
    check(
      Number.isFinite(weeklyBudget) && weeklyBudget > 0 && weeklyBudget <= 100000,
      'Бюджет на тиждень: більше 0 і не більше 100000 грн',
    );

    await db.query(
      `UPDATE profiles SET allergens = $2, daily_kcal = $3, daily_carb_limit = $4,
              meals_per_day = $5, weekly_budget = $6 WHERE user_id = $1`,
      [req.userId, [...new Set(allergens)], dailyKcal, dailyCarbLimit, mealsPerDay, weeklyBudget],
    );
    res.json(await loadProfile(db, req.userId));
  });

  return router;
}
