import { useAuth } from '../auth.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';

const features = [
  { title: 'Безпека', text: 'Страви з вашими алергенами не потрапляють у меню.' },
  { title: 'Комора', text: 'Спершу використовуються продукти, які вже є вдома.' },
  { title: 'Економія', text: 'У списку покупок лише те, чого бракує.' },
];

export default function Home() {
  const { isLoggedIn } = useAuth();

  return (
    <section>
      <h1 className="text-3xl font-bold">Меню на тиждень під ваші обмеження</h1>
      <p className="mt-2 text-cocoa-soft">З урахуванням алергенів, непереносимості та ваших запасів.</p>

      <div className="mt-5 flex flex-wrap gap-3">
        {isLoggedIn ? (
          <>
            <Button to="/menu">Моє меню</Button>
            <Button to="/profile" variant="secondary">
              Мої обмеження
            </Button>
          </>
        ) : (
          <>
            <Button to="/register">Почати</Button>
            <Button to="/login" variant="secondary">
              Увійти
            </Button>
          </>
        )}
      </div>

      <ul className="mt-8 grid gap-4 sm:grid-cols-3">
        {features.map((feature) => (
          <Card as="li" key={feature.title}>
            <h2 className="font-semibold text-terracotta">{feature.title}</h2>
            <p className="mt-1 text-sm">{feature.text}</p>
          </Card>
        ))}
      </ul>
    </section>
  );
}
