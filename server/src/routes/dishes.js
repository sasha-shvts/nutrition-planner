import { Router } from 'express';
import { describeDish, loadCatalog } from '../catalog.js';
import { loadProfile } from './profile.js';

export function dishesRouter(db) {
  const router = Router();

  router.get('/', async (req, res) => {
    const [{ ingredientsById, dishesById }, profile] = await Promise.all([
      loadCatalog(db),
      loadProfile(db, req.userId),
    ]);
    res.json(
      [...dishesById.values()]
        .map((dish) => describeDish(dish, ingredientsById, profile.allergens))
        .sort((a, b) => a.name.localeCompare(b.name, 'uk')),
    );
  });

  return router;
}
