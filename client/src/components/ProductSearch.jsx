import { useState } from 'react';
import { searchProducts } from '../food.js';
import Field from './Field.jsx';

// Поле з випадним списком продуктів: у профілі (виключення) та в коморі
export default function ProductSearch({ label, products, hidden = [], query, onQuery, onPick }) {
  const [open, setOpen] = useState(false);
  const found = searchProducts(products, query, hidden);

  function pick(product) {
    setOpen(false);
    onPick(product);
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') setOpen(false);
    if (event.key !== 'Enter') return;
    // Enter вибирає перший варіант, а не відправляє форму
    if (open && query.trim() && found.length > 0) {
      event.preventDefault();
      pick(found[0]);
    }
  }

  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Field
        label={label}
        type="search"
        autoComplete="off"
        placeholder="Почніть писати назву"
        value={query}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          onQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
      />
      {open && (
        <ul
          className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-2xl border border-sand bg-white py-1 shadow-lg"
          // Щоб поле не втратило фокус раніше, ніж спрацює натискання
          onMouseDown={(e) => e.preventDefault()}
        >
          {found.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => pick(product)}
                className="w-full cursor-pointer px-4 py-2 text-left hover:bg-sand focus:bg-sand"
              >
                {product.name}
              </button>
            </li>
          ))}
          {found.length === 0 && (
            <li className="px-4 py-2 text-sm text-cocoa-soft">Нічого не знайдено. Спробуйте коротше.</li>
          )}
        </ul>
      )}
    </div>
  );
}
