import { useAuth } from '../auth.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';

const features = [
  { title: 'Безпека', text: 'Страви з алергенами та продуктами, які ви виключили, не потрапляють у меню.' },
  { title: 'Режим діабету', text: 'Без доданого цукру та з денним лімітом вуглеводів.' },
  { title: 'Ваш режим', text: 'Від 2 до 5 прийомів їжі, порції під вашу норму калорій.' },
  { title: 'Комора', text: 'Спершу використовуються продукти, які вже є вдома.' },
  { title: 'Економія', text: 'Меню в межах бюджету, а в списку покупок лише те, чого бракує.' },
  { title: 'Рецепти й друк', text: 'Приготування кожної страви, меню та список можна роздрукувати.' },
];

export default function Home() {
  const { isLoggedIn } = useAuth();

  return (
    <section>
      <h1 className="text-3xl font-bold">Меню на тиждень під ваші обмеження</h1>
      <p className="mt-2 text-cocoa-soft">З урахуванням алергенів, непереносимості, бюджету та ваших запасів.</p>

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
