export const allergenNames = {
  gluten: 'Глютен',
  lactose: 'Лактоза',
  milk: 'Молочний білок',
  nuts: 'Горіхи',
  peanuts: 'Арахіс',
  eggs: 'Яйця',
  fish: 'Риба',
  seafood: 'Морепродукти',
  soy: 'Соя',
};

export const mealNames = {
  breakfast: 'Сніданок',
  lunch: 'Обід',
  dinner: 'Вечеря',
  snack: 'Перекус',
};

/** Назва прийому їжі в меню: другий перекус називається так само, як перший */
export const slotName = (slot) => mealNames[slot === 'snack2' ? 'snack' : slot];

const SOON_DAYS = 3;

/** Сьогоднішня дата у форматі РРРР-ММ-ДД за часом пристрою */
export const todayString = () => new Date().toLocaleDateString('sv-SE');

export function expiryStatus(expiresAt, today) {
  if (!expiresAt) return null;
  const daysLeft = (Date.parse(expiresAt) - Date.parse(today)) / 86_400_000;
  if (daysLeft < 0) return 'expired';
  return daysLeft <= SOON_DAYS ? 'soon' : null;
}

export function filterDishes(dishes, { query = '', mealType = '', safeOnly = false, hiddenOnly = false, fromPantry = false }) {
  const text = query.trim().toLocaleLowerCase('uk');
  const matches = (value) => value.toLocaleLowerCase('uk').includes(text);
  const found = dishes.filter(
    (dish) =>
      (!fromPantry || (dish.safe && !dish.hidden && dish.pantry.have > 0)) &&
      (!safeOnly || dish.safe) &&
      (!hiddenOnly || dish.hidden) &&
      (!mealType || dish.mealTypes.includes(mealType)) &&
      (!text || matches(dish.name) || dish.items.some((item) => matches(item.name))),
  );
  // Спершу страви, для яких бракує найменше
  return fromPantry ? found.sort((a, b) => a.pantry.missing.length - b.pantry.missing.length) : found;
}

export const pantryText = ({ missing }) =>
  missing.length === 0 ? 'Усе потрібне є вдома' : `Бракує: ${missing.join(', ').toLocaleLowerCase('uk')}`;

/** Ключ позначки «куплено»: якщо потрібна кількість зміниться, позначка зніметься */
export const shoppingKey = (item) => `${item.ingredientId}:${item.neededGrams}`;

/** Позначені позиції списку як продукти для комори: купують цілими упаковками */
export const boughtItems = (items, checked) =>
  items
    .filter((item) => checked.includes(shoppingKey(item)))
    .map(({ ingredientId, packs, packGrams }) => ({ ingredientId, grams: packs * packGrams }));

/** Продукти, назва яких містить запит, без прихованих; без запиту всі */
export function searchProducts(products, query, excluded) {
  const text = query.trim().toLocaleLowerCase('uk');
  return products.filter(
    (p) => !excluded.includes(p.id) && p.name.toLocaleLowerCase('uk').includes(text),
  );
}

/** Пояснення, якщо за день помітно менше норми (понад 10%), інакше null */
export function calorieNotice(kcal, norm, meals) {
  if (kcal >= norm * 0.9) return null;
  const advice = meals < 5 ? ' Щоб наблизитися до норми, виберіть у профілі більше прийомів їжі.' : '';
  return `Цього дня ${kcal} ккал, це менше за вашу норму ${norm} ккал. Порції не збільшуються понад подвійні, щоб залишатися реалістичними.${advice}`;
}

/** Чим меню, складене раніше, уже не відповідає профілю */
export function menuWarnings({ dailyCarbLimit, profileMeals }, carbs, meals) {
  const warnings = [];
  if (dailyCarbLimit !== null && carbs > dailyCarbLimit) {
    warnings.push(`Цього дня ${carbs} г вуглеводів, а ваш ліміт ${dailyCarbLimit} г. Складіть меню заново.`);
  }
  if (profileMeals !== meals) {
    warnings.push(`У профілі тепер прийомів їжі: ${profileMeals}, а в цьому меню: ${meals}. Складіть меню заново.`);
  }
  return warnings;
}

/** Пояснення, якщо в меню є повтори страв, інакше null */
export function repeatNotice(entries) {
  const unique = new Set(entries.map((e) => e.dish.id));
  return unique.size < entries.length
    ? 'Деякі страви в цьому меню повторюються. Зазвичай різноманіття більше, якщо підняти бюджет.'
    : null;
}

/** Що сталося з коморою після «Приготовано» */
export function cookNotice(used) {
  if (used.length === 0) return 'Позначено. У коморі не було продуктів цієї страви, тож нічого не списано.';
  return `З комори списано: ${used.map((u) => `${u.name} ${u.grams} г`).join(', ')}.`;
}

export function uncookNotice(returned) {
  if (returned.length === 0) return 'Скасовано. Повертати в комору нічого.';
  return `Скасовано. У комору повернуто: ${returned.map((r) => `${r.name} ${r.grams} г`).join(', ')}.`;
}

/** Тиждень для друку: по одному рядку на день */
export const weekRows = ({ startDate, entries }) =>
  [0, 1, 2, 3, 4, 5, 6].map((day) => {
    const list = entries.filter((e) => e.day === day);
    return { title: dayTitle(startDate, day), entries: list, kcal: sumNutrition(list).kcal };
  });

export function sumNutrition(entries) {
  const total = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
  for (const { dish } of entries) {
    for (const key of Object.keys(total)) total[key] += dish.nutrition[key];
  }
  return total;
}

const dayNames = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'Пʼятниця', 'Субота'];

export function dayTitle(startDate, day) {
  const date = new Date(`${startDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + day);
  const [, month, number] = date.toISOString().slice(0, 10).split('-');
  return `${dayNames[date.getUTCDay()]}, ${number}.${month}`;
}

export const money = (value) => `${value.toLocaleString('uk-UA', { maximumFractionDigits: 2 })} грн`;

const EGG_GRAMS = 55;

export function amountText({ name, neededGrams, packs, packGrams }) {
  const amount = (grams) =>
    name === 'Яйця' ? `${Math.ceil(grams / EGG_GRAMS)} шт.` : `${grams} г`;
  const approx = name === 'Яйця' ? '≈ ' : '';
  return `потрібно ${approx}${amount(neededGrams)} · упаковок: ${packs} по ${amount(packGrams)}`;
}

/** [[відділ, позиції], …] у тому порядку, в якому їх віддав сервер */
export function groupByCategory(items) {
  const groups = new Map();
  for (const item of items) {
    if (!groups.has(item.category)) groups.set(item.category, []);
    groups.get(item.category).push(item);
  }
  return [...groups];
}

export function startDay(startDate, today) {
  const day = Math.round((Date.parse(today) - Date.parse(startDate)) / 86_400_000);
  return day >= 0 && day < 7 ? day : 0;
}

export const shortDay = (startDate, day) => {
  const [name, date] = dayTitle(startDate, day).split(', ');
  const short = { Понеділок: 'Пн', Вівторок: 'Вт', Середа: 'Ср', Четвер: 'Чт', 'Пʼятниця': 'Пт', Субота: 'Сб', Неділя: 'Нд' };
  return { name: short[name], date };
};

/** Підсумок тижня: калорії по днях, середні за день і верх шкали графіка */
export function weekSummary({ entries, dailyKcal }) {
  const days = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    day,
    kcal: sumNutrition(entries.filter((e) => e.day === day)).kcal,
  }));
  const week = sumNutrition(entries);
  const average = Object.fromEntries(
    Object.entries(week).map(([key, value]) => [key, Math.round(value / 7)]),
  );
  return { days, average, scale: Math.max(dailyKcal, ...days.map((d) => d.kcal)) };
}

const whenText = (days) => (days === 0 ? 'сьогодні' : days === 1 ? 'завтра' : `за ${days} дні`);

/** Нагадування над коморою: що використати скоро і що вже прострочене */
export function expiryReminder(items, today) {
  const soon = new Map();
  const expired = new Set();
  // Спершу найближчий термін, щоб продукт із кількох записів називався раз
  const dated = items.filter((i) => i.expiresAt).sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
  for (const { name, expiresAt } of dated) {
    const status = expiryStatus(expiresAt, today);
    const lower = name.toLocaleLowerCase('uk');
    if (status === 'expired') expired.add(lower);
    if (status === 'soon' && !soon.has(lower)) {
      soon.set(lower, (Date.parse(expiresAt) - Date.parse(today)) / 86_400_000);
    }
  }
  return {
    soon: soon.size
      ? `Використайте скоро: ${[...soon].map(([name, days]) => `${name} (${whenText(days)})`).join(', ')}.`
      : null,
    expired: expired.size ? `Прострочено: ${[...expired].join(', ')}. Меню ці продукти не враховує.` : null,
  };
}
