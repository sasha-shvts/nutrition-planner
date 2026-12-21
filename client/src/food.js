export const allergenNames = {
  gluten: 'Глютен',
  lactose: 'Лактоза',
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

export function filterDishes(dishes, { query = '', mealType = '', safeOnly = false }) {
  const text = query.trim().toLocaleLowerCase('uk');
  const matches = (value) => value.toLocaleLowerCase('uk').includes(text);
  return dishes.filter(
    (dish) =>
      (!safeOnly || dish.safe) &&
      (!mealType || dish.mealTypes.includes(mealType)) &&
      (!text || matches(dish.name) || dish.items.some((item) => matches(item.name))),
  );
}

/** До 8 продуктів, назва яких містить запит і які ще не виключені */
export function searchProducts(products, query, excluded) {
  const text = query.trim().toLocaleLowerCase('uk');
  if (!text) return [];
  return products
    .filter((p) => !excluded.includes(p.id) && p.name.toLocaleLowerCase('uk').includes(text))
    .slice(0, 8);
}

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
