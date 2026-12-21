// Перевірка вхідних даних. Помилка з кодом 400 перетворюється на відповідь у app.js.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function check(condition, message) {
  if (!condition) throw new HttpError(400, message);
}

export const isIntInRange = (value, min, max) =>
  Number.isInteger(value) && value >= min && value <= max;

export function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // 30 лютого JavaScript «переносить» на березень, тому звіряємо назад
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
