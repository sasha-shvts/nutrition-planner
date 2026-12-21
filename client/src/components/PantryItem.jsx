import { useState } from 'react';
import { expiryStatus } from '../food.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import Field from './Field.jsx';

const badges = {
  soon: { text: 'Скоро зіпсується', color: 'bg-amber-100 text-amber-900' },
  expired: { text: 'Прострочено', color: 'bg-red-100 text-red-800' },
};

export default function PantryItem({ item, today, onSave, onDelete }) {
  const [draft, setDraft] = useState(null);
  const badge = badges[expiryStatus(item.expiresAt, today)];

  async function handleSubmit(event) {
    event.preventDefault();
    const saved = await onSave(item.id, {
      grams: Number(draft.grams),
      expiresAt: draft.expiresAt || null,
    });
    if (saved) setDraft(null);
  }

  if (draft) {
    return (
      <Card as="li">
        <form onSubmit={handleSubmit} className="space-y-3">
          <p className="font-semibold">{item.name}</p>
          <Field
            label="Кількість, г"
            type="number"
            required
            min="1"
            max="100000"
            value={draft.grams}
            onChange={(e) => setDraft({ ...draft, grams: e.target.value })}
          />
          <Field
            label="Придатний до"
            type="date"
            value={draft.expiresAt}
            onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value })}
          />
          <div className="flex gap-2">
            <Button type="submit">Зберегти</Button>
            <Button type="button" variant="secondary" onClick={() => setDraft(null)}>
              Скасувати
            </Button>
          </div>
        </form>
      </Card>
    );
  }

  return (
    <Card as="li" className="flex flex-col gap-1">
      <p className="font-semibold">{item.name}</p>
      <p className="text-sm text-cocoa-soft">
        {item.grams} г
        {item.expiresAt && ` · до ${item.expiresAt.split('-').reverse().join('.')}`}
      </p>
      {badge && <p className={`self-start rounded-full px-3 py-1 text-xs font-medium ${badge.color}`}>{badge.text}</p>}
      <div className="mt-auto flex gap-2 pt-3">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setDraft({ grams: item.grams, expiresAt: item.expiresAt ?? '' })}
        >
          Змінити
        </Button>
        <Button type="button" variant="secondary" onClick={() => onDelete(item)}>
          Видалити
        </Button>
      </div>
    </Card>
  );
}
