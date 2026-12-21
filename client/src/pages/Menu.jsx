import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import DishCard from '../components/DishCard.jsx';
import Message from '../components/Message.jsx';
import ReplaceDialog from '../components/ReplaceDialog.jsx';
import { dayTitle, mealNames, money, sumNutrition } from '../food.js';

export default function Menu() {
  const [menu, setMenu] = useState(undefined);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [replacing, setReplacing] = useState(null);

  useEffect(() => {
    api('/menu')
      .then((data) => setMenu(data.menu))
      .catch((err) => setError(err.message));
  }, []);

  async function generate() {
    if (menu && !window.confirm('Скласти нове меню замість поточного?')) return;
    setError('');
    setBusy(true);
    try {
      setMenu((await api('/menu/generate', { method: 'POST' })).menu);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  if (menu === undefined) return error ? <Message>{error}</Message> : <p>Завантаження…</p>;

  const days = [...new Set(menu?.entries.map((e) => e.day))];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Меню на тиждень</h1>
        <Button type="button" onClick={generate} disabled={busy}>
          {busy ? 'Складаємо…' : menu ? 'Скласти заново' : 'Скласти меню'}
        </Button>
      </div>

      <Message>{error}</Message>

      {!menu && (
        <p className="text-cocoa-soft">
          Меню ще немає. Перевірте обмеження в профілі, додайте продукти в комору та натисніть «Скласти меню».
        </p>
      )}

      {menu && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p>
            Докупити на <strong>{money(menu.totalCost)}</strong> з бюджету {money(menu.weeklyBudget)}
          </p>
          <Button to="/shopping" variant="secondary">
            Список покупок
          </Button>
        </Card>
      )}

      {days.map((day) => {
        const entries = menu.entries.filter((e) => e.day === day);
        const total = sumNutrition(entries);
        return (
          <section key={day}>
            <h2 className="text-xl font-semibold">{dayTitle(menu.startDate, day)}</h2>
            <p className="text-sm text-cocoa-soft">
              За день: {total.kcal} ккал · Б {total.protein} г · Ж {total.fat} г · В {total.carbs} г
            </p>
            <div className={`mt-3 grid gap-4 sm:grid-cols-2 ${entries.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
              {entries.map((entry) => (
                <div key={entry.id} className="flex flex-col">
                  <p className="mb-1 text-sm font-medium">{mealNames[entry.slot]}</p>
                  <DishCard
                    dish={entry.dish}
                    action={
                      <Button type="button" variant="secondary" onClick={() => setReplacing(entry)}>
                        Замінити
                      </Button>
                    }
                  />
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {replacing && (
        <ReplaceDialog
          entry={replacing}
          onClose={() => setReplacing(null)}
          onReplaced={(updated) => {
            setMenu(updated);
            setReplacing(null);
          }}
        />
      )}
    </section>
  );
}
