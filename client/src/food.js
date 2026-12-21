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
