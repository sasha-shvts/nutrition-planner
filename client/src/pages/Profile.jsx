import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Button from '../components/Button.jsx';
import CalorieCalculator from '../components/CalorieCalculator.jsx';
import Card from '../components/Card.jsx';
import ExcludedProducts from '../components/ExcludedProducts.jsx';
import Field from '../components/Field.jsx';
import Message from '../components/Message.jsx';
import Select from '../components/Select.jsx';
import { allergenNames } from '../food.js';

// У полях форми числа зберігаються як рядки
const toForm = (p) => ({ ...p, dailyCarbLimit: p.dailyCarbLimit ?? '' });
const toProfile = (f) => ({
  allergens: f.allergens,
  dailyKcal: Number(f.dailyKcal),
  dailyCarbLimit: f.dailyCarbLimit === '' ? null : Number(f.dailyCarbLimit),
  mealsPerDay: Number(f.mealsPerDay),
  weeklyBudget: Number(f.weeklyBudget),
  excludedIngredients: f.excludedIngredients,
  diabetes: f.diabetes,
});

export default function Profile() {
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api('/profile')
      .then((profile) => setForm(toForm(profile)))
      .catch((err) => setError(err.message));
  }, []);

  if (!form) return error ? <Message>{error}</Message> : <p>Завантаження…</p>;

  function update(changes) {
    setForm({ ...form, ...changes });
    setSaved(false);
  }

  function toggle(code) {
    update({
      allergens: form.allergens.includes(code)
        ? form.allergens.filter((a) => a !== code)
        : [...form.allergens, code],
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaved(false);
    try {
      setForm(toForm(await api('/profile', { method: 'PUT', body: toProfile(form) })));
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  }

  const number = (name, label, props) => (
    <Field
      label={label}
      type="number"
      inputMode="numeric"
      value={form[name]}
      onChange={(e) => update({ [name]: e.target.value })}
      {...props}
    />
  );

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-bold">Мої обмеження</h1>

      <Card as="fieldset">
        <legend className="float-left w-full font-semibold">Алергени та непереносимості</legend>
        <div className="clear-left grid grid-cols-2 gap-2 pt-3 sm:grid-cols-3">
          {Object.entries(allergenNames).map(([code, name]) => (
            <label
              key={code}
              className={`cursor-pointer rounded-full border px-3 py-2 text-center text-sm focus-within:outline-2 focus-within:outline-terracotta ${
                form.allergens.includes(code)
                  ? 'border-terracotta bg-terracotta text-white'
                  : 'border-sand'
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={form.allergens.includes(code)}
                onChange={() => toggle(code)}
              />
              {name}
            </label>
          ))}
        </div>
      </Card>

      <Card>
        <ExcludedProducts
          selected={form.excludedIngredients}
          onChange={(excludedIngredients) => update({ excludedIngredients })}
        />
      </Card>

      <Card>
        <label className="flex cursor-pointer items-center gap-3 font-semibold">
          <input
            type="checkbox"
            className="size-5 accent-terracotta"
            checked={form.diabetes}
            onChange={(e) => update({ diabetes: e.target.checked })}
          />
          Діабет
        </label>
        {form.diabetes && (
          <p className="mt-2 text-sm text-cocoa-soft">
            Страви з цукром, медом і родзинками не пропонуватимуться. Вкажіть нижче денний ліміт
            вуглеводів, який визначив ваш лікар. Сайт не замінює медичної консультації.
          </p>
        )}
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        {number('dailyKcal', 'Калорії за день, ккал', { required: true, min: 1000, max: 6000 })}
        {number(
          'dailyCarbLimit',
          form.diabetes ? 'Ліміт вуглеводів за день, г' : 'Ліміт вуглеводів за день, г (необов’язково)',
          { min: 1, max: 1000, required: form.diabetes },
        )}
        {number('weeklyBudget', 'Бюджет на тиждень, грн', {
          required: true,
          min: 1,
          max: 100000,
          step: 'any',
        })}
        <Select
          label="Прийомів їжі на день"
          value={form.mealsPerDay}
          onChange={(e) => update({ mealsPerDay: e.target.value })}
        >
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
          <option value="5">5</option>
        </Select>
        <CalorieCalculator diabetes={form.diabetes} onApply={(dailyKcal) => update({ dailyKcal })} />
      </Card>

      <Message>{error}</Message>
      <Message type="success">{saved && 'Збережено'}</Message>
      <Button type="submit">Зберегти</Button>
    </form>
  );
}
