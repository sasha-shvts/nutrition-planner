import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Message from '../components/Message.jsx';
import { amountText, groupByCategory, money } from '../food.js';

// Відмітки «куплено» зберігаються в браузері
function readChecked() {
  try {
    return JSON.parse(localStorage.getItem('checked')) ?? [];
  } catch {
    return [];
  }
}

export default function ShoppingList() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [checked, setChecked] = useState(readChecked);

  useEffect(() => {
    api('/shopping-list')
      .then(setList)
      .catch((err) => setError(err.message));
  }, []);

  if (!list) return error ? <Message>{error}</Message> : <p>Завантаження…</p>;

  // Ключ містить кількість: якщо вона зміниться, позначка зніметься
  const keyOf = (item) => `${item.ingredientId}:${item.neededGrams}`;

  function toggle(key) {
    const next = checked.includes(key) ? checked.filter((k) => k !== key) : [...checked, key];
    setChecked(next);
    localStorage.setItem('checked', JSON.stringify(next));
  }

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-bold">Список покупок</h1>

      {list.skipped > 0 && (
        <Message>
          Страв, які вам більше не підходять: {list.skipped}. Продукти для них не враховано, складіть меню заново.
        </Message>
      )}

      {list.items.length === 0 ? (
        <>
          <p className="text-cocoa-soft">Купувати нічого. Якщо меню ще немає, складіть його.</p>
          <Button to="/menu">До меню</Button>
        </>
      ) : (
        <>
          {groupByCategory(list.items).map(([category, items]) => (
            <Card key={category}>
              <h2 className="font-semibold text-terracotta">{category}</h2>
              <ul className="divide-y divide-sand">
                {items.map((item) => {
                  const key = keyOf(item);
                  const done = checked.includes(key);
                  return (
                    <li key={item.ingredientId}>
                      <label className="flex cursor-pointer items-center gap-3 py-3">
                        <input
                          type="checkbox"
                          className="size-5 shrink-0 accent-terracotta"
                          checked={done}
                          onChange={() => toggle(key)}
                        />
                        <span className={`flex-1 ${done ? 'text-cocoa-soft line-through' : ''}`}>
                          <span className="block font-medium">{item.name}</span>
                          <span className="text-sm text-cocoa-soft">{amountText(item)}</span>
                        </span>
                        <span className="whitespace-nowrap">{money(item.cost)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
          <p className="text-right text-lg font-semibold">Разом: {money(list.total)}</p>
          <p className="text-sm text-cocoa-soft">Ціни орієнтовні.</p>
        </>
      )}
    </section>
  );
}
