import { Fragment } from 'react';
import { dishPhoto } from '../dishPhotos.js';
import { allergenNames, mealNames, pantryText } from '../food.js';
import Card from './Card.jsx';

function reasonText({ ingredient, allergen }) {
  if (allergen === 'unknown') return `${ingredient}: невідомий склад`;
  if (allergen === 'excluded') return `${ingredient}: ви виключили цей продукт`;
  if (allergen === 'diabetes') return `${ingredient}: доданий цукор (режим «Діабет»)`;
  return `${ingredient}: ${allergenNames[allergen].toLowerCase()}`;
}

// Один рядок: довгий перелік обрізається, повний видно при наведенні
function Mark({ label, names, color }) {
  if (names.length === 0) return null;
  const text = `${label}: ${names.join(', ').toLocaleLowerCase('uk')}`;
  return <p className={`truncate ${color}`} title={text}>{text}</p>;
}

// action: додаткова кнопка під карткою (наприклад, «Замінити»)
// why: які продукти з комори піде в страву (лише в меню)
// shortage: чого бракує в коморі (лише в режимі «з того, що є»)
export default function DishCard({ dish, action, why, shortage }) {
  const { kcal, protein, fat, carbs } = dish.nutrition;
  const photo = dishPhoto(dish.name);
  const removedText = dish.removed.join(', ').toLocaleLowerCase('uk');
  return (
    <Card as="article" className="flex flex-1 flex-col">
      {photo && (
        <img src={photo} alt={dish.name} loading="lazy" className="mb-3 aspect-[4/3] w-full rounded-2xl object-cover" />
      )}
      <p className="text-xs font-medium text-terracotta">
        {dish.mealTypes.map((type) => mealNames[type]).join(' · ')}
      </p>
      <h3 className="mt-1 font-semibold sm:min-h-12">{dish.name}</h3>
      <p className="mt-1 text-sm sm:min-h-10 text-cocoa-soft">
        {[`${kcal} ккал`, `Б ${protein} г`, `Ж ${fat} г`].map((part) => (
          <Fragment key={part}><span className="whitespace-nowrap">{part} ·</span> </Fragment>
        ))}
        <span className="whitespace-nowrap">В {carbs} г</span>
      </p>
      {/* Без порції та замін рядок лишається порожнім, але займає місце */}
      <div className="mt-2 flex flex-wrap sm:min-h-6 gap-1 text-xs font-medium">
        {dish.portion !== 1 && (
          <span className="rounded-full bg-sand px-3 py-1">Порція ×{dish.portion.toLocaleString('uk-UA')}</span>
        )}
        {dish.removed.length > 0 && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-900">Без: {removedText}</span>
        )}
      </div>

      {/* Місце під два рядки тримаємо завжди, щоб картки лишалися на одному рівні */}
      {why && (
        <div className="mt-2 text-xs sm:min-h-8 font-medium">
          <Mark label="Є вдома" names={why.atHome} color="text-green-800" />
          <Mark label="Скоро зіпсується" names={why.expiring} color="text-amber-800" />
        </div>
      )}

      {shortage && (
        <p className={`mt-2 text-sm font-medium ${shortage.missing.length ? 'text-amber-800' : 'text-green-800'}`}>
          {pantryText(shortage)}
        </p>
      )}

      {!dish.safe && (
        <div className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-800">
          <p className="font-medium">Вам не підходить</p>
          <ul>
            {dish.reasons.map((reason) => (
              <li key={reason.path.join('>') + reason.allergen}>{reasonText(reason)}</li>
            ))}
          </ul>
        </div>
      )}

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-medium">Склад і приготування</summary>
        <ul className="mt-2">
          {dish.items.map((item) => (
            <li key={item.name} className="flex justify-between gap-3">
              <span>{item.name}</span>
              <span className="whitespace-nowrap text-cocoa-soft">{item.grams} г</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 whitespace-pre-line">{dish.steps}</p>
      </details>

      {action && <div className="mt-auto pt-4">{action}</div>}
    </Card>
  );
}
