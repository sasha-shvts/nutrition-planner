import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { createLimiter } from '../limiter.js';
import { check, HttpError } from '../validate.js';

function readCredentials(body) {
  const email = String(body?.email ?? '').trim().toLowerCase();
  const password = body?.password;
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Вкажіть правильну пошту');
  // bcrypt враховує лише перші 72 байти
  check(typeof password === 'string' && password.length >= 8, 'Пароль має містити щонайменше 8 символів');
  check(
    Buffer.byteLength(password) <= 72,
    'Пароль задовгий: не більше 72 латинських або 36 українських літер',
  );
  return { email, password };
}

export function authRouter(db, jwtSecret) {
  const router = Router();
  const tokenFor = (userId) => jwt.sign({ userId }, jwtSecret, { expiresIn: '7d' });

  const limiter = createLimiter();

  router.post('/register', async (req, res) => {
    const { email, password } = readCredentials(req.body);
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash) VALUES ($1, $2)
       ON CONFLICT (email) DO NOTHING RETURNING id`,
      [email, hash],
    );
    if (rows.length === 0) throw new HttpError(409, 'Така пошта вже зареєстрована');

    await db.query('INSERT INTO profiles (user_id) VALUES ($1)', [rows[0].id]);
    res.status(201).json({ token: tokenFor(rows[0].id) });
  });

  router.post('/login', async (req, res) => {
    const { email, password } = readCredentials(req.body);
    // Спроба рахується до перевірки пароля, щоб паралельні запити не обійшли ліміт
    const key = `${req.ip} ${email}`;
    const wait = limiter.hit(key);
    if (wait) throw new HttpError(429, `Забагато спроб входу. Спробуйте через ${wait} хв.`);
    const { rows } = await db.query('SELECT id, password_hash FROM users WHERE email = $1', [email]);
    const valid = rows.length > 0 && (await bcrypt.compare(password, rows[0].password_hash));
    if (!valid) throw new HttpError(401, 'Неправильна пошта або пароль');

    limiter.reset(key);
    res.json({ token: tokenFor(rows[0].id) });
  });

  return router;
}
