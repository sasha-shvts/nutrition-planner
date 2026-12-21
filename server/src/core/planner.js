// Складання меню на тиждень.
// 1) відсіяти небезпечні страви та підібрати порції; 2) жадібно обрати найкращі;
// 3) якщо дорого, замінити на дешевші; 4) покращувати замінами, поки оцінка росте.
import { dishNutrition } from './nutrition.js';
import { portionDish } from './portion.js';
import { bannedIngredients, checkDish, withoutBanned } from './safety.js';
import { scoreDish } from './score.js';
import { shoppingList } from './shopping.js';
import { createStock } from './stock.js';

const DAYS = 7;
// Прийоми їжі в порядку дня залежно від їх кількості
const SLOTS = {
  2: ['breakfast', 'dinner'],
  3: ['breakfast', 'lunch', 'dinner'],
  4: ['breakfast', 'lunch', 'dinner', 'snack'],
  5: ['breakfast', 'snack', 'lunch', 'snack2', 'dinner'],
};
// Другий перекус бере страви з тих самих, що й перший
const mealType = (slot) => (slot === 'snack2' ? 'snack' : slot);
export const MAX_REPEATS = 3;
// maxRepeats: скільки разів страва може бути за тиждень; gap: чи забороняти сусідні дні
const VARIETY_LEVELS = [
  { maxRepeats: 2, gap: true },
  { maxRepeats: MAX_REPEATS, gap: true },
  { maxRepeats: MAX_REPEATS, gap: false },
];
const MAX_PASSES = 200;

export function buildMenu(input) {
  const { dishes, ingredientsById, profile } = input;
  const slots = SLOTS[profile.mealsPerDay];
  const carbLimit = profile.dailyCarbLimit ?? Infinity;

  const banned = bannedIngredients(profile, ingredientsById);
  const safe = dishes
    .map((d) => withoutBanned(d, ingredientsById, profile.allergens, banned))
    .filter((d) => checkDish(d, ingredientsById, profile.allergens, banned).safe)
    .sort((a, b) => a.id - b.id)
    .map((d) => portionDish(d, ingredientsById, profile));
  const candidates = new Map(slots.map((s) => [s, safe.filter((d) => d.mealTypes.includes(mealType(s)))]));

  for (const slot of slots) {
    const count = candidates.get(slot).length;
    if (count === 0) return { ok: false, reason: 'no_safe_dish', slot };
    if (count * MAX_REPEATS < DAYS) return { ok: false, reason: 'not_enough_dishes', slot };
  }

  const carbs = new Map(safe.map((d) => [d.id, dishNutrition(d, ingredientsById).carbs]));
  const context = {
    ...input,
    slots,
    carbLimit,
    candidates,
    carbs,
    dishesById: new Map(safe.map((d) => [d.id, d])),
  };

  // Від різноманітнішого меню до дешевшого: наступний варіант пробуємо,
  // лише якщо попередній не складається (зокрема не вкладається в бюджет)
  let result;
  for (const variety of VARIETY_LEVELS) {
    result = planWeek({ ...context, ...variety });
    if (result.ok) break;
  }
  return result;
}

function planWeek(context) {
  const { profile } = context;
  // Дві стартові точки: за оцінкою та за ціною (якщо перша не вкладається в бюджет)
  let failure;
  let cheapest = Infinity;
  for (const pick of [bestByScore, cheapestToBuy]) {
    const start = greedy(context, pick);
    if (!start.ok) {
      failure = start;
      continue;
    }
    const { entries, cost } = reduceCost(context, start.entries);
    if (cost <= profile.weeklyBudget) {
      const improved = improve(context, entries);
      return {
        ok: true,
        entries: improved,
        totalCost: costOf(context, improved),
        score: totalScore(context, improved) / improved.length,
      };
    }
    cheapest = Math.min(cheapest, cost);
  }

  if (cheapest === Infinity) return failure;
  return { ok: false, reason: 'budget', minCost: cheapest };
}

const costOf = ({ dishesById, ingredientsById, pantry, today }, entries) =>
  shoppingList(entries, dishesById, ingredientsById, pantry, today).total;

function consume(stock, dish, ingredientsById, day) {
  for (const { ingredientId, grams } of dish.items) {
    if (ingredientsById.get(ingredientId).packPrice > 0) stock.take(ingredientId, grams, day);
  }
}

function bestByScore({ context, options, stock, uses, day }) {
  let best;
  let bestScore = -Infinity;
  for (const dish of options) {
    const { total } = scoreDish(dish, {
      ...context, stock, day, timesUsed: uses.get(dish.id) ?? 0,
    });
    if (total > bestScore) [best, bestScore] = [dish, total];
  }
  return best;
}

function cheapestToBuy({ context, options, entries, day, slot }) {
  let best;
  let bestCost = Infinity;
  for (const dish of options) {
    const cost = costOf(context, [...entries, { day, slot, dishId: dish.id }]);
    if (cost < bestCost) [best, bestCost] = [dish, cost];
  }
  return best;
}

function greedy(context, pick) {
  const { slots, candidates, carbs, carbLimit, pantry, today, ingredientsById, maxRepeats, gap } = context;
  const stock = createStock(pantry, today);
  const uses = new Map();
  const entries = [];
  let usedYesterday = new Set();

  for (let day = 0; day < DAYS; day += 1) {
    let dayCarbs = 0;
    const usedToday = new Set();
    for (const [index, slot] of slots.entries()) {
      const free = (s) => candidates.get(s).filter(
        (d) => (uses.get(d.id) ?? 0) < maxRepeats && !usedToday.has(d.id)
          && !(gap && usedYesterday.has(d.id)),
      );
      // Залишаємо запас вуглеводів на решту прийомів їжі цього дня
      const reserve = slots.slice(index + 1).reduce(
        (sum, s) => sum + Math.min(...free(s).map((d) => carbs.get(d.id))), 0,
      );
      const available = free(slot);
      if (available.length === 0) return { ok: false, reason: 'not_enough_dishes', slot };

      const options = available.filter((d) => dayCarbs + carbs.get(d.id) + reserve <= carbLimit);
      if (options.length === 0) return { ok: false, reason: 'carb_limit', slot };

      const dish = pick({ context, options, stock, uses, entries, day, slot });
      entries.push({ day, slot, dishId: dish.id });
      consume(stock, dish, ingredientsById, day);
      uses.set(dish.id, (uses.get(dish.id) ?? 0) + 1);
      usedToday.add(dish.id);
      dayCarbs += carbs.get(dish.id);
    }
    usedYesterday = usedToday;
  }
  return { ok: true, entries };
}

/** Чи порушує заміна entries[index] на dish обмеження повторів або вуглеводів */
// variety не задано для заміни, яку обирає користувач: тоді діє лише тижнева межа
function limitProblem(carbs, carbLimit, entries, index, dish, variety) {
  const { maxRepeats = MAX_REPEATS, gap = false } = variety ?? {};
  const { day } = entries[index];
  let repeats = 0;
  let dayCarbs = carbs.get(dish.id);
  for (const [i, entry] of entries.entries()) {
    if (i === index) continue;
    if (entry.dishId === dish.id) {
      if (entry.day === day || (gap && Math.abs(entry.day - day) === 1)) return 'repeat';
      repeats += 1;
    }
    if (entry.day === day) dayCarbs += carbs.get(entry.dishId);
  }
  if (repeats >= maxRepeats) return 'repeat';
  return dayCarbs > carbLimit ? 'carbs' : null;
}

const canReplace = ({ carbs, carbLimit, maxRepeats, gap }, entries, index, dish) =>
  limitProblem(carbs, carbLimit, entries, index, dish, { maxRepeats, gap }) === null;

/**
 * Перевіряє заміну, яку обрав користувач.
 * @returns {'slot'|'unsafe'|'repeat'|'carbs'|'budget'|null}
 */
export function replacementProblem(context, entries, index, dish) {
  const { dishesById, ingredientsById, profile } = context;
  if (!dish.mealTypes.includes(mealType(entries[index].slot))) return 'slot';
  const banned = bannedIngredients(profile, ingredientsById);
  if (!checkDish(dish, ingredientsById, profile.allergens, banned).safe) return 'unsafe';

  const carbs = new Map(
    [...dishesById.values()].map((d) => [d.id, dishNutrition(d, ingredientsById).carbs]),
  );
  const limit = profile.dailyCarbLimit ?? Infinity;
  const problem = limitProblem(carbs, limit, entries, index, dish);
  if (problem) return problem;

  // Якщо меню вже дорожче за бюджет (змінилась комора), дозволяємо заміни, що не дорожчають
  const variant = entries.map((e, i) => (i === index ? { ...e, dishId: dish.id } : e));
  const allowed = Math.max(profile.weeklyBudget, costOf(context, entries));
  return costOf(context, variant) > allowed ? 'budget' : null;
}

function* swaps(context, entries) {
  for (const [index, entry] of entries.entries()) {
    for (const dish of context.candidates.get(entry.slot)) {
      if (dish.id !== entry.dishId && canReplace(context, entries, index, dish)) {
        yield entries.map((e, i) => (i === index ? { ...e, dishId: dish.id } : e));
      }
    }
  }
}

function reduceCost(context, start) {
  let entries = start;
  let cost = costOf(context, entries);
  while (cost > context.profile.weeklyBudget) {
    let next;
    let nextCost = cost;
    let nextRecent = Infinity;
    for (const variant of swaps(context, entries)) {
      const variantCost = costOf(context, variant);
      if (variantCost >= cost) continue;
      // Серед дешевших варіантів спершу ті, де менше страв із попередніх меню
      const recent = variant.filter((e) => context.recent?.has(e.dishId)).length;
      if (recent < nextRecent || (recent === nextRecent && variantCost < nextCost)) {
        [next, nextCost, nextRecent] = [variant, variantCost, recent];
      }
    }
    if (!next) break;
    [entries, cost] = [next, nextCost];
  }
  return { entries, cost };
}

function totalScore(context, entries) {
  const { dishesById, ingredientsById, pantry, today } = context;
  const stock = createStock(pantry, today);
  const uses = new Map();
  let sum = 0;
  for (const { day, dishId } of entries) {
    const dish = dishesById.get(dishId);
    const timesUsed = uses.get(dishId) ?? 0;
    sum += scoreDish(dish, { ...context, stock, day, timesUsed }).total;
    consume(stock, dish, ingredientsById, day);
    uses.set(dishId, timesUsed + 1);
  }
  return sum;
}

function improve(context, start) {
  let entries = start;
  let score = totalScore(context, entries);

  for (let pass = 0; pass < MAX_PASSES; pass += 1) {
    let changed = false;
    for (let index = 0; index < entries.length; index += 1) {
      for (const dish of context.candidates.get(entries[index].slot)) {
        if (dish.id === entries[index].dishId || !canReplace(context, entries, index, dish)) continue;

        const variant = entries.map((e, i) => (i === index ? { ...e, dishId: dish.id } : e));
        const variantScore = totalScore(context, variant);
        // Бюджет перевіряємо лише для замін, які справді кращі
        if (variantScore > score + 1e-9 && costOf(context, variant) <= context.profile.weeklyBudget) {
          [entries, score, changed] = [variant, variantScore, true];
        }
      }
    }
    if (!changed) break;
  }
  return entries;
}
