import { useState } from 'react';
import { activityLevels, calorieNorm, carbRange, limits } from '../calories.js';
import Button from './Button.jsx';
import Field from './Field.jsx';
import Select from './Select.jsx';

// Дані для розрахунку нікуди не надсилаються і не зберігаються
export default function CalorieCalculator({ onApply, diabetes }) {
  const [data, setData] = useState({ sex: 'female', age: '', height: '', weight: '', activity: '1.375' });
  const kcal = calorieNorm(data);
  const filled = data.age && data.height && data.weight;
  const carbs = kcal && carbRange(kcal);

  const bind = (name) => ({
    value: data[name],
    onChange: (e) => setData({ ...data, [name]: e.target.value }),
  });
  // Без min/max на полях: інакше калькулятор заважав би зберегти профіль
  const number = (name, label) => (
    <Field
      label={label}
      type="number"
      inputMode="numeric"
      {...bind(name)}
      // Enter тут не має зберігати весь профіль
      onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
    />
  );

  return (
    <details className="sm:col-span-2">
      <summary className="cursor-pointer text-sm font-medium text-terracotta">
        Не знаєте свою норму? Розрахувати
      </summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Select label="Стать" {...bind('sex')}>
          <option value="female">Жіноча</option>
          <option value="male">Чоловіча</option>
        </Select>
        {number('age', `Вік, років (${limits.age.join('–')})`)}
        {number('height', 'Зріст, см')}
        {number('weight', 'Вага, кг')}
        <div className="sm:col-span-2">
          <Select label="Активність" {...bind('activity')}>
            {activityLevels.map(([value, name]) => (
              <option key={value} value={value}>{name}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3" aria-live="polite">
        {kcal && (
          <>
            <p>Орієнтовна норма: <strong>{kcal} ккал</strong></p>
            <Button type="button" variant="secondary" onClick={() => onApply(String(kcal))}>
              Підставити
            </Button>
          </>
        )}
        {!kcal && filled && <p className="text-sm text-amber-800">Перевірте введені дані.</p>}
      </div>
      {/* При діабеті ліміт залежить від лікування, тому його не рахуємо */}
      {diabetes ? (
        <p className="mt-2 text-sm">Ліміт вуглеводів визначає лікар.</p>
      ) : (
        carbs && <p className="mt-2 text-sm">Вуглеводів орієнтовно: {carbs.min}–{carbs.max} г на день</p>
      )}
      <p className="mt-2 text-xs text-cocoa-soft">
        Формула Міффліна–Сан Жеора для здорових дорослих; це оцінка, а не медична порада. Під час
        вагітності чи захворювань норму визначає лікар. Введені дані не зберігаються.
      </p>
    </details>
  );
}
