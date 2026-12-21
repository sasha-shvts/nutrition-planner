import { useEffect, useState } from 'react';
import { api } from '../api.js';
import DishCard from '../components/DishCard.jsx';
import Field from '../components/Field.jsx';
import Message from '../components/Message.jsx';
import Select from '../components/Select.jsx';
import { filterDishes, mealNames } from '../food.js';

export default function Dishes() {
  const [dishes, setDishes] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState({ query: '', mealType: '', safeOnly: false });

  useEffect(() => {
    api('/dishes')
      .then(setDishes)
      .catch((err) => setError(err.message));
  }, []);

  if (!dishes) return error ? <Message>{error}</Message> : <p>Завантаження…</p>;

  const found = filterDishes(dishes, filter);
  const update = (changes) => setFilter({ ...filter, ...changes });

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Страви</h1>

      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <Field
          label="Пошук за назвою або продуктом"
          type="search"
          value={filter.query}
          onChange={(e) => update({ query: e.target.value })}
        />
        <Select label="Прийом їжі" value={filter.mealType} onChange={(e) => update({ mealType: e.target.value })}>
          <option value="">Усі</option>
          {Object.entries(mealNames).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </Select>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-terracotta"
          checked={filter.safeOnly}
          onChange={(e) => update({ safeOnly: e.target.checked })}
        />
        Лише безпечні для мене
      </label>

      <p className="text-sm text-cocoa-soft">Знайдено: {found.length}</p>
      <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {found.map((dish) => (
          <DishCard key={dish.id} dish={dish} />
        ))}
      </div>
    </section>
  );
}
