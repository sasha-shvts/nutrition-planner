# Планувальник харчування

Вебсистема планування харчування з урахуванням медичних обмежень, алергенів та наявних продуктів.
Курсова робота з дисципліни «Веб-технології та веб-дизайн».

## Технології

React, Vite, Tailwind CSS, Node.js, Express, PostgreSQL (Neon), Vitest.

## Запуск

Потрібен Node.js 22.12 або новіший.

У файлі `server/.env` має бути рядок `DATABASE_URL="postgresql://..."`.
Секрет `JWT_SECRET` команда `npm run db:setup` додає сама.

```bash
npm install        # встановити пакети
npm run db:setup   # створити таблиці й наповнити базу
npm run dev        # режим розробки: http://localhost:5173
npm test           # тести
npm run build      # зібрати інтерфейс
npm start          # запустити сервер: http://localhost:3000
```
