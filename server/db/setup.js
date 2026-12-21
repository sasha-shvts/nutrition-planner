// Створює таблиці та наповнює базу: npm run db:setup
import pg from 'pg';
import { connectionConfig } from './config.js';
import { applySchema, seedDatabase } from './seed.js';

let client;
try {
  client = new pg.Client(connectionConfig(process.env.DATABASE_URL));
  await client.connect();
  console.log('Підключення до бази є. Створюю таблиці…');
  await applySchema(client);
  console.log('Записую інгредієнти та страви (це може тривати хвилину)…');
  await seedDatabase(client);

  const { rows } = await client.query(
    'SELECT (SELECT count(*) FROM ingredients) AS i, (SELECT count(*) FROM dishes) AS d',
  );
  console.log(`Готово: інгредієнтів ${rows[0].i}, страв ${rows[0].d}.`);
} catch (error) {
  console.error(`Помилка: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client?.end();
}
