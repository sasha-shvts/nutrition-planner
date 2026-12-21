import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Message from './Message.jsx';
import ProductSearch from './ProductSearch.jsx';

// selected: id виключених продуктів
export default function ExcludedProducts({ selected, onChange }) {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/ingredients').then(setProducts).catch((err) => setError(err.message));
  }, []);

  return (
    <div className="space-y-3">
      <ProductSearch
        label="Ще не можу їсти"
        products={products}
        hidden={selected}
        query={query}
        onQuery={setQuery}
        onPick={(product) => {
          onChange([...selected, product.id]);
          setQuery('');
        }}
      />
      <Message>{error}</Message>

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
