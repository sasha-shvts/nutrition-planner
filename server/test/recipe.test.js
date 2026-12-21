import { describe, expect, it } from 'vitest';
import { dishes } from '../db/data.js';
import { optionalPairs } from '../db/optional.js';
import { renderSteps } from '../src/core/recipe.js';

// Як прибраний продукт міг би згадуватися в тексті
const word = (stem) => new RegExp(`(?<![а-яіїєґ])${stem}`, 'i');
const MENTIONS = {
  Цибуля: word('цибул'), Часник: word('часни'), 'Зелень кропу': word('кр[оі]п'),
  'Зелень петрушки': word('петрушк'), Базилік: word('базилік'), Паприка: word('паприк'),
  'Волоські горіхи': word('горіх'), 'Насіння гарбуза': word('насінн'),
  Мед: word('мед(у|ом)?(?![а-яіїєґ])'), Родзинки: word('родзинк'), Лимон: word('лимон'),
  Сметана: word('сметан'), 'Йогурт натуральний': word('йогурт'), Майонез: word('майонез'),
  Молоко: word('молок'), 'Вершкове масло': word('(вершков|масл)'),
};

// Усі непорожні набори прибраних інгредієнтів однієї страви
const subsets = (list) => list.reduce((all, x) => [...all, ...all.map((s) => [...s, x])], [[]]).slice(1);

describe('renderSteps', () => {
  it('не згадує прибраного за будь-якого поєднання', () => {
    for (const dish of dishes) {
      const optional = optionalPairs.filter((p) => p.dish === dish.name).map((p) => p.ingredient);
      for (const removed of subsets(optional)) {
        const text = renderSteps(dish.steps, removed);
        for (const ingredient of removed) {
          // «Запечене яблуко з медом»: тут прибирають лише родзинки
          expect(text, `${dish.name} без ${removed}`).not.toMatch(MENTIONS[ingredient]);
        }
        expect(text).not.toMatch(/[{}~=]| {2}/);
      }
    }
  });

  it('прибирає порожній крок і нумерує решту заново', () => {
    const steps = dishes.find((d) => d.name === 'Вівсянка з яблуком і льоном').steps;
    const salad = dishes.find((d) => d.name === 'Сир з яблуком').steps;

    expect(renderSteps(salad, ['Мед'])).toBe('1. Натріть яблуко.\n2. Змішайте з сиром.');
    expect(renderSteps(steps, ['Мед'])).toContain('4. Посипте льоном.');
  });

  it('без прибраного повертає повний рецепт', () => {
    const steps = dishes.find((d) => d.name === 'Паста з томатним соусом').steps;

    expect(renderSteps(steps, [])).toContain('1. Обсмажте цибулю та часник на оливковій олії.');
    expect(renderSteps(steps)).toContain('посипте базиліком.');
  });
});
