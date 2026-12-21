/** Страви, які користувач попросив не пропонувати */
export async function loadHidden(db, userId) {
  const { rows } = await db.query(
    'SELECT dish_id AS "dishId" FROM hidden_dishes WHERE user_id = $1',
    [userId],
  );
  return new Set(rows.map((r) => r.dishId));
}
