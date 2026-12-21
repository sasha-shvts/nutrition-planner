import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { requireAuth } from './middleware/auth.js';
import { authRouter } from './routes/auth.js';
import { dishesRouter } from './routes/dishes.js';
import { menuRouter, shoppingRouter } from './routes/menu.js';
import { pantryRouter } from './routes/pantry.js';
import { profileRouter } from './routes/profile.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(currentDir, '../../client/dist');

export function createApp({ db, jwtSecret } = {}) {
  const app = express();
  app.use(express.json());
  // На хостингу перед сервером стоїть проксі: тоді адресу відвідувача беремо з його заголовка
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Без бази (у тесті health) доступна лише перевірка стану
  if (db) {
    const auth = requireAuth(jwtSecret);
    app.use('/api/auth', authRouter(db, jwtSecret));
    app.use('/api/profile', auth, profileRouter(db));
    app.use('/api/pantry', auth, pantryRouter(db));
    app.use('/api/dishes', auth, dishesRouter(db));
    app.use('/api/menu', auth, menuRouter(db));
    app.use('/api/shopping-list', auth, shoppingRouter(db));
    app.get('/api/ingredients', auth, async (req, res) => {
      const { rows } = await db.query('SELECT id, name FROM ingredients ORDER BY name');
      res.json(rows);
    });
  }

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Не знайдено' });
  });

  // Після збірки сервер сам віддає інтерфейс
  if (existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(path.join(clientDir, 'index.html'));
    });
  }

  app.use((error, req, res, next) => {
    const status = error.status ?? 500;
    if (status >= 500) console.error(error);
    // Подробиці внутрішніх помилок користувачу не показуємо.
    // error.type ставить розбір тіла запиту, його повідомлення англійські.
    let message = error.message;
    if (error.type) message = 'Неправильний формат запиту';
    if (status >= 500) message = 'Помилка на сервері';
    res.status(status).json({ error: message });
  });

  return app;
}
