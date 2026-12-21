import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import HideButton from '../components/HideButton.jsx';
import DishCard from '../components/DishCard.jsx';
import MenuPrint from '../components/MenuPrint.jsx';
import Message from '../components/Message.jsx';
import ReplaceDialog from '../components/ReplaceDialog.jsx';
import WeekSummary from '../components/WeekSummary.jsx';
import { calorieNotice, cookNotice, dayTitle, menuWarnings, money, repeatNotice, shortDay, slotName, startDay, sumNutrition, todayString, uncookNotice } from '../food.js';

export default function Menu() {
  const [menu, setMenu] = useState(undefined);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [replacing, setReplacing] = useState(null);
  const [notice, setNotice] = useState('');
  // null: показуємо сьогоднішній день
  const [picked, setPicked] = useState(null);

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
      setNotice('');
      setMenu((await api('/menu/generate', { method: 'POST' })).menu);
      setPicked(null);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  // Прибрану страву одразу пропонуємо замінити в поточному меню
  async function toggleHidden(entry, hidden) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await api(`/dishes/${entry.dish.id}/hidden`, { method: 'PUT', body: { hidden } });
      setMenu((await api('/menu')).menu);
      if (hidden && !entry.cooked) setReplacing(entry);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  async function cook(entry) {
    if (!window.confirm(`Позначити «${entry.dish.name}» приготованою? Продукти спишуться з комори.`)) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const data = await api(`/menu/entries/${entry.id}/cook`, { method: 'POST' });
      setMenu(data.menu);
      setNotice(cookNotice(data.used));
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  async function uncook(entry) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const data = await api(`/menu/entries/${entry.id}/cook`, { method: 'DELETE' });
      setMenu(data.menu);
      setNotice(uncookNotice(data.returned));
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  if (menu === undefined) return error ? <Message>{error}</Message> : <p>Завантаження…</p>;

  const day = menu ? (picked ?? startDay(menu.startDate, todayString())) : 0;
  const entries = menu?.entries.filter((e) => e.day === day) ?? [];
  const total = sumNutrition(entries);

  return (
    <>
      {menu && <MenuPrint menu={menu} />}
      <section className="space-y-6 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">Меню на тиждень</h1>
          <div className="flex flex-wrap gap-2">
            {menu && (
              <Button type="button" variant="secondary" onClick={() => window.print()}>
                Друкувати
              </Button>
            )}
            <Button type="button" onClick={generate} disabled={busy}>
              {busy ? 'Складаємо…' : menu ? 'Скласти заново' : 'Скласти меню'}
            </Button>
          </div>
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

        {menu && <Message type="warning">{repeatNotice(menu.entries)}</Message>}

        {menu && (
          <section>
            <div className="grid grid-cols-7 gap-1 sm:gap-2" aria-label="День тижня">
              {[0, 1, 2, 3, 4, 5, 6].map((index) => {
                const { name, date } = shortDay(menu.startDate, index);
                return (
                  <button
                    key={index}
                    type="button"
                    aria-pressed={index === day}
                    onClick={() => {
                      setPicked(index);
                      setNotice('');
                    }}
                    className={`cursor-pointer rounded-2xl py-2 text-center ${
                      index === day ? 'bg-terracotta text-white' : 'bg-white hover:bg-sand'
                    }`}
                  >
                    <span className="block text-sm font-medium">{name}</span>
                    <span className="block text-xs">{date}</span>
                  </button>
                );
              })}
            </div>

            <h2 className="mt-4 text-xl font-semibold">{dayTitle(menu.startDate, day)}</h2>
            <p className="text-sm text-cocoa-soft">
              За день: {total.kcal} ккал · Б {total.protein} г · Ж {total.fat} г · В {total.carbs} г
            </p>
            <div className="mt-2 space-y-2">
              <Message type="success">{notice}</Message>
              {menuWarnings(menu, total.carbs, entries.length).map((text) => (
                <Message key={text} type="warning">{text}</Message>
              ))}
              <Message type="warning">{calorieNotice(total.kcal, menu.dailyKcal, entries.length)}</Message>
            </div>
            <div
              className={`mt-3 grid gap-4 sm:grid-cols-2 ${entries.length === 4 ? 'lg:grid-cols-4' : entries.length === 2 ? '' : 'lg:grid-cols-3'}`}
            >
              {entries.map((entry) => (
                <div key={entry.id} className="flex flex-col">
                  <p className="mb-1 text-sm font-medium">{slotName(entry.slot)}</p>
                  <DishCard
                    dish={entry.dish}
                    why={entry}
                    action={
                      <div className="flex flex-col gap-2">
                      {entry.cooked ? (
                        <>
                          <p className="py-2 font-medium text-green-800">✓ Приготовано</p>
                          <Button type="button" variant="secondary" onClick={() => uncook(entry)} disabled={busy}>
                            Скасувати
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button type="button" onClick={() => cook(entry)} disabled={busy}>
                            Приготовано
                          </Button>
                          <Button type="button" variant="secondary" onClick={() => setReplacing(entry)}>
                            Замінити
                          </Button>
                        </>
                      )}
                        <HideButton
                          hidden={entry.dish.hidden}
                          disabled={busy}
                          onToggle={(hidden) => toggleHidden(entry, hidden)}
                        />
                      </div>
                    }
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {menu && <WeekSummary menu={menu} />}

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
    </>
  );
}
