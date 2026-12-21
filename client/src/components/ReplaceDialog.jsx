import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { filterDishes, mealNames } from '../food.js';
import Button from './Button.jsx';
import DishCard from './DishCard.jsx';
import Field from './Field.jsx';
import Message from './Message.jsx';

export default function ReplaceDialog({ entry, onReplaced, onClose }) {
  const dialog = useRef(null);
  const [options, setOptions] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    api(`/menu/entries/${entry.id}/alternatives`)
      .then(setOptions)
      .catch((err) => setError(err.message));
  }, [entry.id]);

  async function choose(dishId) {
    setError('');
    try {
      const data = await api(`/menu/entries/${entry.id}`, { method: 'PUT', body: { dishId } });
      onReplaced(data.menu);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="replace-title"
      className="m-auto max-h-[85vh] w-[min(56rem,95vw)] rounded-3xl bg-cream p-5 text-cocoa backdrop:bg-black/40"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="replace-title" className="text-xl font-bold">
          Чим замінити «{entry.dish.name}» ({mealNames[entry.slot].toLowerCase()})
        </h2>
        <Button type="button" variant="secondary" onClick={onClose}>
          Закрити
        </Button>
      </div>

      <div className="mt-3 space-y-3">
        <Field label="Пошук" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Message>{error}</Message>
        {!options && !error && <p>Завантаження…</p>}
        {options?.length === 0 && <p>Немає страв, які вкладаються у ваші обмеження та бюджет.</p>}
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {filterDishes(options ?? [], { query }).map((dish) => (
            <DishCard
              key={dish.id}
              dish={dish}
              action={
                <Button type="button" onClick={() => choose(dish.id)}>
                  Вибрати
                </Button>
              }
            />
          ))}
        </div>
      </div>
    </dialog>
  );
}
