import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { searchProducts } from '../food.js';
import Field from './Field.jsx';
import Message from './Message.jsx';

// selected: id виключених продуктів
export default function ExcludedProducts({ selected, onChange }) {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/ingredients').then(setProducts).catch((err) => setError(err.message));
  }, []);

  const found = searchProducts(products, query, selected);

  return (
    <div className="space-y-3">
      <Field
        label="Ще не можу їсти"
        type="search"
        placeholder="Почніть писати назву, наприклад «кур»"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      />
      <Message>{error}</Message>

      {query.trim() !== '' && (
        <div className="flex flex-wrap gap-2">
          {found.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => {
                onChange([...selected, product.id]);
                setQuery('');
              }}
              className="cursor-pointer rounded-full border border-sand px-3 py-1 text-sm hover:bg-sand"
            >
              + {product.name}
            </button>
          ))}
          {found.length === 0 && (
            <p className="text-sm text-cocoa-soft">Нічого не знайдено. Спробуйте коротшу частину слова.</p>
          )}
        </div>
      )}

      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Виключені продукти">
          {products
            .filter((p) => selected.includes(p.id))
            .map((product) => (
              <li key={product.id}>
                <button
                  type="button"
                  aria-label={`Повернути: ${product.name}`}
                  onClick={() => onChange(selected.filter((id) => id !== product.id))}
                  className="cursor-pointer rounded-full bg-terracotta px-3 py-1 text-sm text-white"
                >
                  {product.name} ×
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
