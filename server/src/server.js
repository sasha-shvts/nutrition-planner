import pg from 'pg';
import { connectionConfig } from '../db/config.js';
import { createApp } from './app.js';

const port = process.env.PORT || 3000;
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  console.error('Немає JWT_SECRET. Запустіть: npm run db:setup');
  process.exit(1);
}

const db = new pg.Pool(connectionConfig(process.env.DATABASE_URL));
// Neon закриває неактивні з’єднання: без обробника сервер би впав
db.on('error', (error) => console.error('Помилка з’єднання з базою:', error.message));

createApp({ db, jwtSecret }).listen(port, () => {
  console.log(`Сервер працює: http://localhost:${port}`);
});
