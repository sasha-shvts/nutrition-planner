import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Message from '../components/Message.jsx';
import { amountText, boughtItems, groupByCategory, money, shoppingKey } from '../food.js';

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

  const [added, setAdded] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/shopping-list')
      .then(setList)
      .catch((err) => setError(err.message));
  }, []);

  if (!list) return error ? <Message>{error}</Message> : <p>Завантаження…</p>;

  const bought = boughtItems(list.items, checked);

  function saveChecked(next) {
    setChecked(next);
    localStorage.setItem('checked', JSON.stringify(next));
  }

  function toggle(key) {
    setAdded(0);
    saveChecked(checked.includes(key) ? checked.filter((k) => k !== key) : [...checked, key]);
  }

  async function addToPantry() {
    setError('');
    setBusy(true);
    try {
      await api('/pantry/bulk', { method: 'POST', body: { items: bought } });
      saveChecked([]);
      setAdded(bought.length);
      setList(await api('/shopping-list'));
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <section className="mx-auto max-w-2xl space-y-4 print:max-w-none print:space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Список покупок</h1>
        {list.items.length > 0 && (
          <Button type="button" variant="secondary" className="print:hidden" onClick={() => window.print()}>
            Друкувати
          </Button>
        )}
      </div>

      <Message>{error}</Message>
      <Message type="success">{added > 0 && `Додано в комору: ${added}`}</Message>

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
          <div className="space-y-4 print:columns-2 print:gap-8 print:space-y-3 print:text-xs">
            {groupByCategory(list.items).map(([category, items]) => (
              <Card key={category} className="print:p-0">
                <h2 className="font-semibold text-terracotta">{category}</h2>
                <ul className="divide-y divide-sand">
                  {items.map((item) => {
                    const key = shoppingKey(item);
                    const done = checked.includes(key);
                    return (
                      <li key={item.ingredientId}>
                        <label className="flex cursor-pointer items-center gap-3 py-3 print:break-inside-avoid print:gap-2 print:py-0.5">
                          <input
                            type="checkbox"
                            className="size-5 shrink-0 accent-terracotta print:size-3"
                            checked={done}
                            onChange={() => toggle(key)}
                          />
                          <span className={`flex-1 ${done ? 'text-cocoa-soft line-through' : ''}`}>
                            <span className="block font-medium">{item.name}</span>
                            <span className="text-sm text-cocoa-soft print:text-[10px]">{amountText(item)}</span>
                          </span>
                          <span className="whitespace-nowrap">{money(item.cost)}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            ))}
          </div>
          <p className="text-right text-lg font-semibold">Разом: {money(list.total)}</p>
          <p className="text-sm text-cocoa-soft">Ціни орієнтовні.</p>
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <Button type="button" onClick={addToPantry} disabled={busy || bought.length === 0}>
              Додати куплене в комору{bought.length > 0 && ` (${bought.length})`}
            </Button>
            <p className="text-sm text-cocoa-soft">Позначте куплене, і воно зʼявиться в коморі цілими упаковками.</p>
          </div>
        </>
      )}
    </section>
  );
}
