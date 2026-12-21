import { Router } from 'express';
import { describeDish, loadCatalog } from '../catalog.js';
import { categoryOf, categoryOrder } from '../categories.js';
import { consumePantry } from '../core/cook.js';
import { buildMenu, replacementProblem } from '../core/planner.js';
import { portionDish } from '../core/portion.js';
import { bannedIngredients, withoutBanned } from '../core/safety.js';
import { shoppingList } from '../core/shopping.js';
import { pantryUsage } from '../core/usage.js';
import { loadHidden } from '../hidden.js';
import { todayInKyiv } from '../today.js';
import { HttpError, isIntInRange } from '../validate.js';
import { loadPantry } from './pantry.js';
import { loadProfile } from './profile.js';

const SLOT_NAMES = { breakfast: 'сніданку', lunch: 'обіду', dinner: 'вечері', snack: 'перекусу', snack2: 'перекусу' };

const FAILURES = {
  no_safe_dish: ({ slot }) => `Немає жодної безпечної страви для ${SLOT_NAMES[slot]}.`,
  not_enough_dishes: ({ slot }) => `Замало безпечних страв для ${SLOT_NAMES[slot]} на тиждень.`,
  carb_limit: () => 'Неможливо вкластися в ліміт вуглеводів. Перевірте значення в профілі.',
  budget: ({ minCost }) =>
    `Бюджет замалий: найдешевше знайдене меню коштує ${Math.ceil(minCost)} грн.`,
  slot: () => 'Ця страва не підходить для цього прийому їжі.',
  hidden: () => 'Ви попросили не пропонувати цю страву.',
  unsafe: () => 'Страва містить заборонені для вас продукти.',
  repeat: () => 'Страва не може повторюватися так часто.',
  carbs: () => 'З цією стравою перевищується ліміт вуглеводів за день.',
  over_budget: () => 'З цією стравою меню перевищує бюджет.',
};

// Порції залежать від того, на скільки прийомів їжі складено саме меню
const mealsIn = (menu) => menu.entries.filter((e) => e.day === 0).length;

async function loadContext(db, userId, menu) {
  const [catalog, profile, pantry, hidden] = await Promise.all([
    loadCatalog(db),
    loadProfile(db, userId),
    loadPantry(db, userId),
    loadHidden(db, userId),
  ]);
  // Спершу прибираємо необовʼязкове, що людині не можна: порція залежить від калорій без нього
  const banned = bannedIngredients(profile, catalog.ingredientsById);
  const adapt = (dish) => withoutBanned(dish, catalog.ingredientsById, profile.allergens, banned);
  // Страви з порціями під норму цього користувача
  const portioned = new Map(
    [...catalog.dishesById].map(([id, dish]) =>
      [id, portionDish(adapt(dish), catalog.ingredientsById, {
        dailyKcal: profile.dailyKcal,
        mealsPerDay: menu ? mealsIn(menu) : profile.mealsPerDay,
      })]),
  );
  // У старому меню дати рахуються від його початку, тому прострочене на сьогодні прибираємо тут
  const today = todayInKyiv();
  const fresh = pantry.filter((p) => !p.expiresAt || p.expiresAt >= today);
  return {
    ...catalog, baseDishes: [...catalog.dishesById.values()], dishesById: portioned, profile, pantry: fresh, hidden,
  };
}

/** Останнє меню користувача або null */
async function loadMenu(db, userId) {
  const { rows } = await db.query(
    `SELECT m.id AS "menuId", to_char(m.start_date, 'YYYY-MM-DD') AS "startDate",
            e.id, e.day, e.slot, e.dish_id AS "dishId", e.cooked,
            e.cooked_used AS "cookedUsed"
     FROM menus m JOIN menu_entries e ON e.menu_id = m.id
     WHERE m.id = (SELECT max(id) FROM menus WHERE user_id = $1)
     ORDER BY e.day, e.id`,
    [userId],
  );
  return rows.length ? { startDate: rows[0].startDate, entries: rows } : null;
}

// Профіль міг змінитися після складання меню, тому небезпечні страви не враховуємо
const safeEntries = ({ dishesById, ingredientsById, profile }, menu) =>
  menu.entries.filter((e) => describeDish(dishesById.get(e.dishId), ingredientsById, profile).safe);

function buildShoppingList(context, menu) {
  const { dishesById, ingredientsById, pantry } = context;
  const safe = safeEntries(context, menu);
  const list = shoppingList(safe, dishesById, ingredientsById, pantry, menu.startDate);

  return {
    items: list.items
      .map((item) => {
        const { name, packGrams } = ingredientsById.get(item.ingredientId);
        return { ...item, name, packGrams, category: categoryOf(name) };
      })
      .sort(
        (a, b) =>
          categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category) ||
          a.name.localeCompare(b.name, 'uk'),
      ),
    total: list.total,
    skipped: menu.entries.length - safe.length,
  };
}

function presentMenu(context, menu) {
  const { dishesById, ingredientsById, profile, pantry } = context;
  const safe = safeEntries(context, menu);
  const usage = pantryUsage(safe, dishesById, ingredientsById, pantry, menu.startDate);
  const usageById = new Map(safe.map((e, i) => [e.id, usage[i]]));
  const { hidden } = context;
  const names = (ids = []) => ids.map((id) => ingredientsById.get(id).name);
  return {
    startDate: menu.startDate,
    totalCost: buildShoppingList(context, menu).total,
    weeklyBudget: profile.weeklyBudget,
    dailyKcal: profile.dailyKcal,
    dailyCarbLimit: profile.dailyCarbLimit,
    profileMeals: profile.mealsPerDay,
    entries: menu.entries.map(({ id, day, slot, dishId, cooked }) => ({
      id, day, slot, cooked,
      atHome: names(usageById.get(id)?.atHome),
      expiring: names(usageById.get(id)?.expiring),
      dish: { ...describeDish(dishesById.get(dishId), ingredientsById, profile), hidden: hidden.has(dishId) },
    })),
  };
}

// Приготовану страву вже не замінити й не приготувати вдруге
function checkNotCooked(menu, index) {
  if (menu.entries[index].cooked) throw new HttpError(409, 'Цю страву вже приготовано');
}

async function findEntry(db, userId, rawId) {
  const menu = await loadMenu(db, userId);
  const index = menu?.entries.findIndex((e) => e.id === Number(rawId)) ?? -1;
  if (index < 0) throw new HttpError(404, 'Не знайдено');
  return { menu, index };
}

const problemFor = (context, menu, index, dish) =>
  replacementProblem({ ...context, today: menu.startDate }, menu.entries, index, dish);

export function menuRouter(db) {
  const router = Router();

  router.get('/', async (req, res) => {
    const menu = await loadMenu(db, req.userId);
    if (!menu) return res.json({ menu: null });
    res.json({ menu: presentMenu(await loadContext(db, req.userId, menu), menu) });
  });

  router.post('/generate', async (req, res) => {
    const context = await loadContext(db, req.userId);
    const today = todayInKyiv();
    // Страви двох останніх меню отримують нижчий пріоритет
    const previous = await db.query(
      `SELECT DISTINCT e.dish_id AS "dishId" FROM menu_entries e
       JOIN menus m ON m.id = e.menu_id WHERE m.user_id = $1`,
      [req.userId],
    );
    const result = buildMenu({
      ...context, dishes: context.baseDishes.filter((d) => !context.hidden.has(d.id)), today,
      recent: new Set(previous.rows.map((r) => r.dishId)),
    });
    if (!result.ok) {
      const { ok, ...failure } = result;
      let error = FAILURES[failure.reason](failure);
      if (context.hidden.size > 0 && ['no_safe_dish', 'not_enough_dishes'].includes(failure.reason)) {
        error += ' Ви прибрали деякі страви з пропозицій: поверніть деякі з них у розділі «Страви».';
      }
      return res.status(422).json({ ...failure, error });
    }

    // Один запит: меню і всі його страви записуються разом або не записуються зовсім
    const { rows } = await db.query(
      `WITH menu AS (
         INSERT INTO menus (user_id, start_date) VALUES ($1, $2) RETURNING id
       )
       INSERT INTO menu_entries (menu_id, day, slot, dish_id)
       SELECT menu.id, e.day, e.slot, e."dishId"
       FROM menu, json_to_recordset($3::json) AS e(day int, slot text, "dishId" int)
       RETURNING menu_id`,
      [req.userId, today, JSON.stringify(result.entries)],
    );
    // Зберігаються лише два останні меню
    await db.query(
      `DELETE FROM menus WHERE user_id = $1 AND id NOT IN
         (SELECT id FROM menus WHERE user_id = $1 ORDER BY id DESC LIMIT 2)`,
      [req.userId],
    );

    res.status(201).json({ menu: presentMenu(context, await loadMenu(db, req.userId)) });
  });

  router.post('/entries/:id/cook', async (req, res) => {
    const { menu, index } = await findEntry(db, req.userId, req.params.id);
    checkNotCooked(menu, index);
    const context = await loadContext(db, req.userId, menu);
    const entry = menu.entries[index];
    const { changes, used, taken } = consumePantry(
      context.pantry, context.dishesById.get(entry.dishId).items, todayInKyiv(),
    );

    // Один запит: позначка й комора змінюються разом, а повторне натискання нічого не списує
    const { rows } = await db.query(
      `WITH mark AS (
         UPDATE menu_entries SET cooked = TRUE, cooked_used = $3::jsonb
         WHERE id = $1 AND NOT cooked RETURNING id
       ), change AS (
         SELECT c.id, c.grams FROM json_to_recordset($2::json) AS c(id int, grams int), mark
       ), removed AS (
         DELETE FROM pantry_items p USING change c WHERE p.id = c.id AND c.grams = 0
       ), updated AS (
         UPDATE pantry_items p SET grams = c.grams FROM change c WHERE p.id = c.id AND c.grams > 0
       )
       SELECT id FROM mark`,
      [entry.id, JSON.stringify(changes), JSON.stringify(taken)],
    );
    if (rows.length === 0) throw new HttpError(409, 'Цю страву вже приготовано');

    const [updatedMenu, updatedContext] = await Promise.all([
      loadMenu(db, req.userId),
      loadContext(db, req.userId, menu),
    ]);
    res.json({
      menu: presentMenu(updatedContext, updatedMenu),
      used: used.map(({ ingredientId, grams }) => ({
        name: context.ingredientsById.get(ingredientId).name, grams,
      })),
    });
  });

  router.delete('/entries/:id/cook', async (req, res) => {
    const { menu, index } = await findEntry(db, req.userId, req.params.id);
    const entry = menu.entries[index];
    // Однаковий продукт з однаковим терміном повертаємо одним записом
    const lots = new Map();
    for (const { ingredientId, grams, expiresAt } of entry.cookedUsed ?? []) {
      const key = `${ingredientId} ${expiresAt}`;
      lots.set(key, { ingredientId, expiresAt, grams: grams + (lots.get(key)?.grams ?? 0) });
    }

    // Один запит: позначка знімається разом із поверненням, і лише один раз
    const { rows } = await db.query(
      `WITH mark AS (
         UPDATE menu_entries SET cooked = FALSE, cooked_used = NULL
         WHERE id = $1 AND cooked RETURNING id
       ), back AS (
         SELECT b.*, (SELECT min(p.id) FROM pantry_items p
                      WHERE p.user_id = $2 AND p.ingredient_id = b."ingredientId"
                        AND p.expires_at IS NOT DISTINCT FROM b."expiresAt") AS pantry_id
         FROM json_to_recordset($3::json) AS b("ingredientId" int, grams int, "expiresAt" date), mark
       ), updated AS (
         UPDATE pantry_items p SET grams = p.grams + b.grams FROM back b WHERE p.id = b.pantry_id
       ), inserted AS (
         INSERT INTO pantry_items (user_id, ingredient_id, grams, expires_at)
         SELECT $2, "ingredientId", grams, "expiresAt" FROM back WHERE pantry_id IS NULL
       )
       SELECT id FROM mark`,
      [entry.id, req.userId, JSON.stringify([...lots.values()])],
    );
    if (rows.length === 0) throw new HttpError(409, 'Цю страву ще не приготовано');

    const context = await loadContext(db, req.userId, menu);
    const returned = new Map();
    for (const { ingredientId, grams } of lots.values()) {
      returned.set(ingredientId, grams + (returned.get(ingredientId) ?? 0));
    }
    res.json({
      menu: presentMenu(context, await loadMenu(db, req.userId)),
      returned: [...returned].map(([id, grams]) => ({
        name: context.ingredientsById.get(id).name, grams,
      })),
    });
  });

  router.get('/entries/:id/alternatives', async (req, res) => {
    const { menu, index } = await findEntry(db, req.userId, req.params.id);
    checkNotCooked(menu, index);
    const context = await loadContext(db, req.userId, menu);
    const options = [...context.dishesById.values()]
      .filter((d) => d.id !== menu.entries[index].dishId && !context.hidden.has(d.id)
        && !problemFor(context, menu, index, d))
      .map((d) => describeDish(d, context.ingredientsById, context.profile))
      .sort((a, b) => a.name.localeCompare(b.name, 'uk'));
    res.json(options);
  });

  router.put('/entries/:id', async (req, res) => {
    const { menu, index } = await findEntry(db, req.userId, req.params.id);
    checkNotCooked(menu, index);
    const context = await loadContext(db, req.userId, menu);
    const dishId = req.body?.dishId;
    const dish = isIntInRange(dishId, 1, 2147483647) ? context.dishesById.get(dishId) : null;
    if (!dish) throw new HttpError(400, 'Такої страви немає');

    const problem = context.hidden.has(dishId) ? 'hidden' : problemFor(context, menu, index, dish);
    if (problem) {
      const message = FAILURES[problem === 'budget' ? 'over_budget' : problem]();
      return res.status(422).json({ reason: problem, error: message });
    }

    await db.query('UPDATE menu_entries SET dish_id = $2 WHERE id = $1', [
      menu.entries[index].id,
      dishId,
    ]);
    res.json({ menu: presentMenu(context, await loadMenu(db, req.userId)) });
  });

  return router;
}

export function shoppingRouter(db) {
  const router = Router();

  router.get('/', async (req, res) => {
    const menu = await loadMenu(db, req.userId);
    if (!menu) return res.json({ items: [], total: 0, skipped: 0 });
    res.json(buildShoppingList(await loadContext(db, req.userId, menu), menu));
  });

  return router;
}
