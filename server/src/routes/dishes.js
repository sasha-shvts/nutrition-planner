import { Router } from 'express';
import { describeDish, loadCatalog } from '../catalog.js';
import { pantryMatch } from '../core/have.js';
import { loadHidden } from '../hidden.js';
import { todayInKyiv } from '../today.js';
import { HttpError, isIntInRange } from '../validate.js';
import { loadPantry } from './pantry.js';
import { loadProfile } from './profile.js';

export function dishesRouter(db) {
  const router = Router();

  router.get('/', async (req, res) => {
    const [{ ingredientsById, dishesById }, profile, hidden, pantry] = await Promise.all([
      loadCatalog(db),
      loadProfile(db, req.userId),
      loadHidden(db, req.userId),
      loadPantry(db, req.userId),
    ]);
    const today = todayInKyiv();
    res.json(
      [...dishesById.values()]
        .map((dish) => {
          const described = describeDish(dish, ingredientsById, profile);
          return {
            ...described,
            hidden: hidden.has(dish.id),
            pantry: pantryMatch(described.items, pantry, today),
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'uk')),
    );
  });

  router.put('/:id/hidden', async (req, res) => {
    const { hidden } = req.body ?? {};
    if (typeof hidden !== 'boolean') throw new HttpError(400, 'Неправильний формат запиту');
    const id = Number(req.params.id);
    const { rows } = isIntInRange(id, 1, 2147483647)
      ? await db.query('SELECT id FROM dishes WHERE id = $1', [id])
      : { rows: [] };
    if (rows.length === 0) throw new HttpError(404, 'Не знайдено');

    await db.query(
      hidden
        ? 'INSERT INTO hidden_dishes (user_id, dish_id) VALUES ($1, $2) ON CONFLICT DO NOTHING'
        : 'DELETE FROM hidden_dishes WHERE user_id = $1 AND dish_id = $2',
      [req.userId, id],
    );
    res.status(204).end();
  });

  return router;
}
