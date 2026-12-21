import { describe, expect, it } from 'vitest';
import { expiryStatus, filterDishes, searchProducts, calorieNotice, menuWarnings, repeatNotice, cookNotice, weekSummary, pantryText, expiryReminder, uncookNotice } from '../src/food.js';

describe('expiryStatus', () => {
  const today = '2026-12-21';
  it('позначає прострочене', () => expect(expiryStatus('2026-12-20', today)).toBe('expired'));
  it('сьогодні та за 3 дні: скоро зіпсується', () => {
    expect(expiryStatus('2026-12-21', today)).toBe('soon');
    expect(expiryStatus('2026-12-24', today)).toBe('soon');
  });
  it('пізніше або без терміну: без позначки', () => {
    expect(expiryStatus('2026-12-25', today)).toBeNull();
    expect(expiryStatus(null, today)).toBeNull();
  });
});

describe('filterDishes', () => {
  const dishes = [
    { name: 'Борщ', mealTypes: ['lunch'], safe: true, items: [{ name: 'Буряк' }] },
    { name: 'Сирники', mealTypes: ['breakfast'], safe: false, items: [{ name: 'Сир кисломолочний' }] },
  ];
  const names = (filter) => filterDishes(dishes, filter).map((d) => d.name);

  it('без умов повертає все', () => expect(names({})).toEqual(['Борщ', 'Сирники']));
  it('шукає за назвою та інгредієнтом без огляду на регістр', () => {
    expect(names({ query: 'борщ' })).toEqual(['Борщ']);
    expect(names({ query: ' КИСЛОМ' })).toEqual(['Сирники']);
  });
  it('фільтрує за прийомом їжі та безпекою', () => {
    expect(names({ mealType: 'breakfast' })).toEqual(['Сирники']);
    expect(names({ safeOnly: true })).toEqual(['Борщ']);
  });
});

describe('searchProducts', () => {
  const products = [{ id: 1, name: 'Куряче філе' }, { id: 2, name: 'Мед' }, { id: 3, name: 'Кукурудза' }];

  it('шукає за частиною назви без урахування регістру й без уже виключених', () => {
    expect(searchProducts(products, ' КУ ', [3]).map((p) => p.id)).toEqual([1]);
    expect(searchProducts(products, '', [2]).map((p) => p.id)).toEqual([1, 3]);
  });
});

describe('calorieNotice', () => {
  it('мовчить, якщо до норми бракує не більше 10%', () => {
    expect(calorieNotice(1800, 2000, 3)).toBeNull();
    expect(calorieNotice(2300, 2000, 3)).toBeNull();
  });

  it('пояснює нестачу й радить більше прийомів їжі', () => {
    expect(calorieNotice(1650, 2000, 2)).toMatch(/1650 ккал.*2000.*більше прийомів їжі/);
    expect(calorieNotice(1650, 2000, 5)).not.toMatch(/більше прийомів їжі/);
  });
});

describe('menuWarnings', () => {
  const menu = { dailyCarbLimit: 200, profileMeals: 3 };

  it('мовчить, коли меню відповідає профілю', () => {
    expect(menuWarnings(menu, 200, 3)).toEqual([]);
    expect(menuWarnings({ dailyCarbLimit: null, profileMeals: 3 }, 900, 3)).toEqual([]);
  });

  it('попереджає про перевищення вуглеводів та іншу кількість прийомів їжі', () => {
    const [carbs, meals] = menuWarnings(menu, 260, 5);
    expect(carbs).toMatch(/260 г.*200 г/);
    expect(meals).toMatch(/3.*5/);
  });
});

describe('repeatNotice', () => {
  const entries = (...ids) => ids.map((id) => ({ dish: { id } }));

  it('попереджає, якщо страви в меню повторюються', () => {
    expect(repeatNotice(entries(1, 2, 1))).toMatch('повторюються');
  });

  it('мовчить, якщо всі страви різні', () => {
    expect(repeatNotice(entries(1, 2, 3))).toBeNull();
  });
});

describe('cookNotice', () => {
  it('перелічує списане', () => {
    expect(cookNotice([{ name: 'Рис', grams: 65 }, { name: 'Нут', grams: 40 }]))
      .toBe('З комори списано: Рис 65 г, Нут 40 г.');
  });

  it('пояснює, чому нічого не списано', () => {
    expect(cookNotice([])).toMatch('нічого не списано');
  });
});

describe('filterDishes: прибрані страви', () => {
  it('лишає тільки їх, коли ввімкнено фільтр', () => {
    const list = [
      { name: 'Борщ', mealTypes: ['lunch'], items: [], safe: true, hidden: true },
      { name: 'Плов', mealTypes: ['lunch'], items: [], safe: true, hidden: false },
    ];

    expect(filterDishes(list, { hiddenOnly: true }).map((d) => d.name)).toEqual(['Борщ']);
    expect(filterDishes(list, {})).toHaveLength(2);
  });
});

describe('weekSummary', () => {
  const entry = (day, kcal) => ({ day, dish: { nutrition: { kcal, protein: 20, fat: 10, carbs: 50 } } });
  const entries = [0, 1, 2, 3, 4, 5, 6].flatMap((day) => [entry(day, 900), entry(day, day === 6 ? 1600 : 900)]);

  it('рахує калорії по днях і середні значення за день', () => {
    const summary = weekSummary({ entries, dailyKcal: 2000 });

    expect(summary.days.map((d) => d.kcal)).toEqual([1800, 1800, 1800, 1800, 1800, 1800, 2500]);
    expect(summary.average).toEqual({ kcal: 1900, protein: 40, fat: 20, carbs: 100 });
  });

  it('шкала вміщує і норму, і найбільший день', () => {
    expect(weekSummary({ entries, dailyKcal: 2000 }).scale).toBe(2500);
    expect(weekSummary({ entries, dailyKcal: 3000 }).scale).toBe(3000);
  });
});

describe('з того, що є', () => {
  const dish = (name, have, missing, extra = {}) => (
    { name, mealTypes: ['lunch'], items: [], safe: true, pantry: { have, missing }, ...extra }
  );
  const dishes = [
    dish('Борщ', 1, ['а', 'б']),
    dish('Плов', 3, []),
    dish('Юшка', 0, ['а']),
    dish('Рагу', 2, ['а']),
    dish('Омлет', 2, [], { safe: false }),
    dish('Салат', 2, [], { hidden: true }),
  ];

  it('лишає безпечні страви з продуктами вдома, спершу ті, де бракує найменше', () => {
    expect(filterDishes(dishes, { fromPantry: true }).map((d) => d.name)).toEqual(['Плов', 'Рагу', 'Борщ']);
  });

  it('пише, чого бракує', () => {
    expect(pantryText({ have: 3, missing: [] })).toBe('Усе потрібне є вдома');
    expect(pantryText({ have: 1, missing: ['Цибуля', 'Морква'] })).toBe('Бракує: цибуля, морква');
  });
});

describe('expiryReminder', () => {
  const item = (name, expiresAt) => ({ name, expiresAt });
  const today = '2026-12-21';

  it('перелічує, що скоро зіпсується і за скільки днів, та окремо прострочене', () => {
    const items = [
      item('Кефір', '2026-12-20'), item('Молоко', '2026-12-21'), item('Банан', '2026-12-22'),
      item('Куряче філе', '2026-12-24'), item('Банан', '2026-12-23'), item('Рис', '2027-05-01'), item('Сіль', null),
    ];

    expect(expiryReminder(items, today)).toEqual({
      soon: 'Використайте скоро: молоко (сьогодні), банан (завтра), куряче філе (за 3 дні).',
      expired: 'Прострочено: кефір. Меню ці продукти не враховує.',
    });
  });

  it('без таких продуктів мовчить', () => {
    expect(expiryReminder([item('Рис', null)], today)).toEqual({ soon: null, expired: null });
  });
});

describe('uncookNotice', () => {
  it('перелічує повернуте або каже, що повертати нічого', () => {
    expect(uncookNotice([{ name: 'Рис', grams: 65 }])).toBe('Скасовано. У комору повернуто: Рис 65 г.');
    expect(uncookNotice([])).toBe('Скасовано. Повертати в комору нічого.');
  });
});
