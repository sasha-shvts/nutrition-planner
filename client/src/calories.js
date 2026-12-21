// Орієнтовна норма калорій: формула Міффліна–Сан Жеора × коефіцієнт активності.
export const activityLevels = [
  ['1.2', 'Мало руху, сидяча робота'],
  ['1.375', 'Легкі тренування 1–3 рази на тиждень'],
  ['1.55', 'Тренування 3–5 разів на тиждень'],
  ['1.725', 'Інтенсивні тренування 6–7 разів на тиждень'],
  ['1.9', 'Дуже важка фізична праця'],
];

// Формулу виведено на даних дорослих 19–78 років
export const limits = { age: [19, 78], height: [120, 230], weight: [35, 250] };

/** Значення полів (рядки) → ккал за день, округлені до десятків, або null */
export function calorieNorm(input) {
  const values = {};
  for (const [name, [min, max]] of Object.entries(limits)) {
    values[name] = Number(input[name]);
    if (!(values[name] >= min && values[name] <= max)) return null;
  }
  const { age, height, weight } = values;
  const resting = 10 * weight + 6.25 * height - 5 * age + (input.sex === 'male' ? 5 : -161);
  const kcal = Math.round((resting * Number(input.activity)) / 10) * 10;
  // Межі такі самі, як у профілі
  return kcal >= 1000 && kcal <= 6000 ? kcal : null;
}

/** Орієнтовні вуглеводи для здорових дорослих: 45–65% калорій, 4 ккал на грам */
export function carbRange(kcal) {
  const grams = (share) => Math.round((kcal * share) / 4 / 10) * 10;
  return { min: grams(0.45), max: grams(0.65) };
}
