import { money, slotName, weekRows } from '../food.js';

const cell = 'border border-black p-2 text-left align-top';

// Друкована форма: увесь тиждень однією таблицею, видно лише під час друку
export default function MenuPrint({ menu }) {
  const rows = weekRows(menu);
  const slots = ['breakfast', 'snack', 'lunch', 'snack2', 'dinner'].filter((slot) =>
    menu.entries.some((e) => e.slot === slot),
  );

  return (
    <div className="hidden text-black print:block">
      <h1 className="text-xl font-bold">Меню на тиждень</h1>
      <p className="mb-3 text-sm">
        {rows[0].title} – {rows[6].title}. Докупити на {money(menu.totalCost)}.
      </p>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            <th className={cell}>День</th>
            {slots.map((slot) => (
              <th key={slot} className={cell}>
                {slotName(slot)}
              </th>
            ))}
            <th className={cell}>Ккал за день</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.title} className="break-inside-avoid">
              <th className={cell}>{row.title}</th>
              {slots.map((slot) => {
                const dish = row.entries.find((e) => e.slot === slot)?.dish;
                return (
                  <td key={slot} className={cell}>
                    {dish?.name}
                    {dish && dish.portion !== 1 && ` (порція ×${dish.portion.toLocaleString('uk-UA')})`}
                  </td>
                );
              })}
              <td className={cell}>{row.kcal}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs">Система допомагає планувати меню і не замінює консультацію лікаря.</p>
    </div>
  );
}
