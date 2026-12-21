import { shortDay, weekSummary } from '../food.js';
import Card from './Card.jsx';

// Стовпчики калорій по днях із лінією норми та середні значення за день
export default function WeekSummary({ menu }) {
  const { days, average, scale } = weekSummary(menu);
  const percent = (kcal) => `${(kcal / scale) * 100}%`;

  return (
    <Card as="section" aria-labelledby="week-summary">
      <h2 id="week-summary" className="text-xl font-semibold">Підсумок за тиждень</h2>
      <p className="mt-1 text-sm text-cocoa-soft">
        Калорії по днях. Пунктир — ваша норма, {menu.dailyKcal} ккал.
      </p>

      {/* pt-6: місце для підпису над найвищим стовпчиком */}
      <div className="pt-6">
        <div className="relative flex h-40 gap-2 border-b border-sand">
          <div
            className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-cocoa-soft"
            style={{ bottom: percent(menu.dailyKcal) }}
          />
          {days.map(({ day, kcal }) => (
            <div key={day} className="flex h-full flex-1 flex-col items-center justify-end" title={`${kcal} ккал`}>
              <span className="relative mb-1 shrink-0 rounded bg-white px-1 text-xs">{kcal}</span>
              <div className="w-full max-w-10 shrink-0 rounded-t bg-terracotta" style={{ height: percent(kcal) }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-2 text-center text-xs text-cocoa-soft">
          {days.map(({ day }) => (
            <span key={day} className="flex-1">{shortDay(menu.startDate, day).name}</span>
          ))}
        </div>
      </div>

      <p className="mt-4 text-sm font-medium">У середньому за день</p>
      <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['Калорії', `${average.kcal} ккал`],
          ['Білки', `${average.protein} г`],
          ['Жири', `${average.fat} г`],
          ['Вуглеводи', `${average.carbs} г`],
        ].map(([name, value]) => (
          <div key={name} className="rounded-2xl bg-cream px-4 py-2">
            <dt className="text-xs text-cocoa-soft">{name}</dt>
            <dd className="text-lg font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
