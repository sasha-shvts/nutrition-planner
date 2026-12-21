import { Router } from 'express';
import { check, HttpError, isDate, isIntInRange } from '../validate.js';

export async function loadPantry(db, userId) {
  const { rows } = await db.query(
    `SELECT p.id, p.ingredient_id AS "ingredientId", i.name, p.grams,
            to_char(p.expires_at, 'YYYY-MM-DD') AS "expiresAt"
     FROM pantry_items p JOIN ingredients i ON i.id = p.ingredient_id
     WHERE p.user_id = $1
     ORDER BY p.expires_at NULLS LAST, i.name, p.id`,
    [userId],
  );
  return rows;
}

function readAmount(body) {
  const grams = body?.grams;
  const expiresAt = body?.expiresAt ?? null;
  check(isIntInRange(grams, 1, 100000), 'Кількість: ціле число грамів від 1 до 100000');
  check(expiresAt === null || isDate(expiresAt), 'Дата має бути у форматі РРРР-ММ-ДД');
  return { grams, expiresAt };
}

function readId(value) {
  const id = Number(value);
  if (!isIntInRange(id, 1, 2147483647)) throw new HttpError(404, 'Не знайдено');
  return id;
}

export function pantryRouter(db) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await loadPantry(db, req.userId));
  });

  router.post('/', async (req, res) => {
    const { grams, expiresAt } = readAmount(req.body);
    const ingredientId = req.body.ingredientId;
    check(isIntInRange(ingredientId, 1, 2147483647), 'Виберіть продукт');
    const found = await db.query('SELECT 1 FROM ingredients WHERE id = $1', [ingredientId]);
    check(found.rows.length > 0, 'Такого продукту немає');

    const { rows } = await db.query(
      `INSERT INTO pantry_items (user_id, ingredient_id, grams, expires_at)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [req.userId, ingredientId, grams, expiresAt],
    );
    res.status(201).json({ id: rows[0].id });
  });

  // Усе куплене за списком: один запит, тому додається все або нічого
  router.post('/bulk', async (req, res) => {
    const items = req.body?.items;
    check(Array.isArray(items) && items.length > 0 && items.length <= 200, 'Нічого додавати');
    for (const item of items) {
      check(isIntInRange(item?.ingredientId, 1, 2147483647), 'Такого продукту немає');
      readAmount(item);
    }
    const ids = [...new Set(items.map((i) => i.ingredientId))];
    const found = await db.query('SELECT id FROM ingredients WHERE id = ANY($1)', [ids]);
    check(found.rows.length === ids.length, 'Такого продукту немає');

    await db.query(
      `INSERT INTO pantry_items (user_id, ingredient_id, grams)
       SELECT $1, "ingredientId", grams
       FROM json_to_recordset($2::json) AS i("ingredientId" int, grams int)`,
      [req.userId, JSON.stringify(items)],
    );
    res.status(201).json({ added: items.length });
  });

  router.put('/:id', async (req, res) => {
    const id = readId(req.params.id);
    const { grams, expiresAt } = readAmount(req.body);
    const { rows } = await db.query(
      `UPDATE pantry_items SET grams = $3, expires_at = $4
       WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, req.userId, grams, expiresAt],
    );
    if (rows.length === 0) throw new HttpError(404, 'Не знайдено');
    res.json({ id });
  });

  router.delete('/:id', async (req, res) => {
    const { rows } = await db.query(
      'DELETE FROM pantry_items WHERE id = $1 AND user_id = $2 RETURNING id',
      [readId(req.params.id), req.userId],
    );
    if (rows.length === 0) throw new HttpError(404, 'Не знайдено');
    res.status(204).end();
  });

  return router;
}
