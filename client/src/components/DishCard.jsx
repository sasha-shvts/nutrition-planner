import { dishPhoto } from '../dishPhotos.js';
import { allergenNames, mealNames } from '../food.js';
import Card from './Card.jsx';

function reasonText({ ingredient, allergen }) {
  if (allergen === 'unknown') return `${ingredient}: невідомий склад`;
  if (allergen === 'excluded') return `${ingredient}: ви виключили цей продукт`;
  if (allergen === 'diabetes') return `${ingredient}: доданий цукор (режим «Діабет»)`;
  return `${ingredient}: ${allergenNames[allergen].toLowerCase()}`;
}

// action: додаткова кнопка під карткою (наприклад, «Замінити»)
export default function DishCard({ dish, action }) {
  const { kcal, protein, fat, carbs } = dish.nutrition;
  const photo = dishPhoto(dish.name);
  return (
    <Card as="article" className="flex flex-col">
      {photo && (
        <img src={photo} alt={dish.name} loading="lazy" className="mb-3 aspect-[4/3] w-full rounded-2xl object-cover" />
      )}
      <p className="text-xs font-medium text-terracotta">
        {dish.mealTypes.map((type) => mealNames[type]).join(' · ')}
      </p>
      <h3 className="mt-1 font-semibold">{dish.name}</h3>
      <p className="mt-1 text-sm text-cocoa-soft">
        {kcal} ккал · Б {protein} г · Ж {fat} г · В {carbs} г
      </p>
      {dish.portion !== 1 && (
        <p className="mt-2 self-start rounded-full bg-sand px-3 py-1 text-xs font-medium">
          Порція ×{dish.portion.toLocaleString('uk-UA')}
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
