CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id          INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  allergens        TEXT[] NOT NULL DEFAULT '{}',
  daily_kcal       INTEGER NOT NULL DEFAULT 2000 CHECK (daily_kcal > 0),
  daily_carb_limit INTEGER CHECK (daily_carb_limit > 0),
  meals_per_day    INTEGER NOT NULL DEFAULT 3 CHECK (meals_per_day BETWEEN 2 AND 5),
  weekly_budget    NUMERIC(10, 2) NOT NULL DEFAULT 2000 CHECK (weekly_budget > 0)
);

CREATE TABLE IF NOT EXISTS ingredients (
  id                SERIAL PRIMARY KEY,
  name              TEXT NOT NULL UNIQUE,
  allergens         TEXT[] NOT NULL DEFAULT '{}',
  composition_known BOOLEAN NOT NULL DEFAULT TRUE,
  kcal              NUMERIC(7, 2) NOT NULL,
  protein           NUMERIC(6, 2) NOT NULL,
  fat               NUMERIC(6, 2) NOT NULL,
  carbs             NUMERIC(6, 2) NOT NULL,
  pack_grams        INTEGER NOT NULL CHECK (pack_grams > 0),
  pack_price        NUMERIC(8, 2) NOT NULL CHECK (pack_price >= 0)
);

-- Склад складених продуктів (соус, хліб тощо)
CREATE TABLE IF NOT EXISTS ingredient_parts (
  parent_id INTEGER NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  child_id  INTEGER NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  PRIMARY KEY (parent_id, child_id)
);

CREATE TABLE IF NOT EXISTS dishes (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  meal_types TEXT[] NOT NULL,
  steps      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS dish_items (
  dish_id       INTEGER NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id),
  grams         INTEGER NOT NULL CHECK (grams > 0),
  PRIMARY KEY (dish_id, ingredient_id)
);

CREATE TABLE IF NOT EXISTS pantry_items (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id),
  grams         INTEGER NOT NULL CHECK (grams > 0),
  expires_at    DATE
);

CREATE TABLE IF NOT EXISTS menus (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS menu_entries (
  id      SERIAL PRIMARY KEY,
  menu_id INTEGER NOT NULL REFERENCES menus(id) ON DELETE CASCADE,
  day     INTEGER NOT NULL CHECK (day BETWEEN 0 AND 6),
  slot    TEXT NOT NULL CHECK (slot IN ('breakfast', 'lunch', 'dinner', 'snack', 'snack2')),
  dish_id INTEGER NOT NULL REFERENCES dishes(id),
  UNIQUE (menu_id, day, slot)
);

-- Перший день меню: від нього рахуються терміни придатності
ALTER TABLE menus ADD COLUMN IF NOT EXISTS start_date DATE NOT NULL DEFAULT CURRENT_DATE;

-- Від 2 до 5 прийомів їжі: оновлюємо обмеження в уже створених таблицях
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_meals_per_day_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_meals_per_day_check CHECK (meals_per_day BETWEEN 2 AND 5);
ALTER TABLE menu_entries DROP CONSTRAINT IF EXISTS menu_entries_slot_check;
ALTER TABLE menu_entries ADD CONSTRAINT menu_entries_slot_check
  CHECK (slot IN ('breakfast', 'lunch', 'dinner', 'snack', 'snack2'));

-- Інгредієнт, без якого страву теж можна приготувати
ALTER TABLE dish_items ADD COLUMN IF NOT EXISTS optional BOOLEAN NOT NULL DEFAULT FALSE;

-- Страви, які людина попросила не пропонувати
CREATE TABLE IF NOT EXISTS hidden_dishes (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dish_id INTEGER NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, dish_id)
);

-- Страву вже приготували, її продукти списано з комори
ALTER TABLE menu_entries ADD COLUMN IF NOT EXISTS cooked BOOLEAN NOT NULL DEFAULT FALSE;
-- Що саме списано, щоб позначку можна було скасувати
ALTER TABLE menu_entries ADD COLUMN IF NOT EXISTS cooked_used JSONB;

-- Власні виключення продуктів і режим «Діабет»
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS excluded_ingredients INTEGER[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS diabetes BOOLEAN NOT NULL DEFAULT FALSE;
