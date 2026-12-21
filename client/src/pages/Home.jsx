import { useEffect, useState } from 'react';

const features = [
  { title: 'Безпека', text: 'Страви з вашими алергенами не потрапляють у меню.' },
  { title: 'Комора', text: 'Спершу використовуються продукти, які вже є вдома.' },
  { title: 'Економія', text: 'У списку покупок лише те, чого бракує.' },
];

export default function Home() {
  const [serverStatus, setServerStatus] = useState('перевіряємо…');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error('bad status');
        setServerStatus('працює');
      })
      .catch(() => setServerStatus('недоступний'));
  }, []);

  return (
    <section>
      <h1 className="text-3xl font-bold">Меню на тиждень під ваші обмеження</h1>
      <p className="mt-2 text-slate-600">
        З урахуванням алергенів, непереносимості та ваших запасів.
      </p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {features.map((feature) => (
          <li key={feature.title} className="rounded-xl bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-emerald-700">{feature.title}</h2>
            <p className="mt-1 text-sm">{feature.text}</p>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-sm text-slate-500">Сервер: {serverStatus}</p>
    </section>
  );
}
