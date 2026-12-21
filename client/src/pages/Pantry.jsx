import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import Message from '../components/Message.jsx';
import PantryItem from '../components/PantryItem.jsx';
import ProductSearch from '../components/ProductSearch.jsx';
import { expiryReminder, todayString } from '../food.js';

const emptyForm = { ingredientId: '', query: '', grams: '', expiresAt: '' };

export default function Pantry() {
  const [items, setItems] = useState(null);
  const [ingredients, setIngredients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const today = todayString();

  useEffect(() => {
    Promise.all([api('/pantry'), api('/ingredients')])
      .then(([pantry, list]) => {
        setItems(pantry);
        setIngredients(list);
      })
      .catch((err) => setError(err.message));
  }, []);

  // Виконує зміну на сервері та перечитує комору
  async function change(path, options) {
    setError('');
    try {
      await api(path, options);
      setItems(await api('/pantry'));
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function handleAdd(event) {
    event.preventDefault();
    if (!form.ingredientId) {
      setError('Виберіть продукт зі списку');
      return;
    }
    const added = await change('/pantry', {
      method: 'POST',
      body: {
        ingredientId: Number(form.ingredientId),
        grams: Number(form.grams),
        expiresAt: form.expiresAt || null,
      },
    });
    if (added) setForm(emptyForm);
  }

  if (!items) return error ? <Message>{error}</Message> : <p>Завантаження…</p>;

  const reminder = expiryReminder(items, today);

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Комора</h1>

      <Message type="warning">{reminder.soon}</Message>
      <Message>{reminder.expired}</Message>

      <Card>
        <form onSubmit={handleAdd} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
          <ProductSearch
            label="Продукт"
            products={ingredients}
            query={form.query}
            onQuery={(query) => setForm({ ...form, query, ingredientId: '' })}
            onPick={(product) => setForm({ ...form, query: product.name, ingredientId: product.id })}
          />
          <Field
            label="Кількість, г"
            type="number"
            required
            min="1"
            max="100000"
            value={form.grams}
            onChange={(e) => setForm({ ...form, grams: e.target.value })}
          />
          <Field
            label="Придатний до"
            type="date"
            value={form.expiresAt}
            onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
          />
          <Button type="submit" style={{ alignSelf: 'end' }}>
            Додати
          </Button>
        </form>
      </Card>

      <Message>{error}</Message>

      {items.length === 0 ? (
        <p className="text-cocoa-soft">Комора порожня. Додайте продукти, які є вдома.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <PantryItem
              key={item.id}
              item={item}
              today={today}
              onSave={(id, body) => change(`/pantry/${id}`, { method: 'PUT', body })}
              onDelete={(target) => {
                if (window.confirm(`Видалити «${target.name}» з комори?`)) {
                  change(`/pantry/${target.id}`, { method: 'DELETE' });
                }
              }}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
