// Обмеження кількості спроб (проти підбору пароля). Лічильники в памʼяті сервера.
export function createLimiter({ max = 10, windowMs = 15 * 60_000, now = Date.now } = {}) {
  const attempts = new Map();

  return {
    /** Рахує спробу. Повертає 0, якщо можна, інакше скільки хвилин чекати */
    hit(key) {
      const time = now();
      for (const [k, v] of attempts) if (v.until <= time) attempts.delete(k);
      const entry = attempts.get(key) ?? { count: 0, until: time + windowMs };
      attempts.set(key, entry);
      entry.count += 1;
      return entry.count > max ? Math.ceil((entry.until - time) / 60_000) : 0;
    },
    reset(key) {
      attempts.delete(key);
    },
  };
}
