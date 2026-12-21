// Фільтр безпеки: чи містить страва заборонені алергени, зокрема приховані.

// Спрощений перелік доданого цукру для режиму «Діабет»
const DIABETES_PRODUCTS = ['Цукор', 'Мед', 'Родзинки'];

/** Продукти, заборонені саме цьому користувачу: Map id → причина */
export function bannedIngredients({ excludedIngredients = [], diabetes = false }, ingredientsById) {
  const banned = new Map(excludedIngredients.map((id) => [id, 'excluded']));
  if (diabetes) {
    for (const { id, name } of ingredientsById.values()) {
      if (DIABETES_PRODUCTS.includes(name)) banned.set(id, 'diabetes');
    }
  }
  return banned;
}

/**
 * Обходить склад кожного інгредієнта в глибину.
 * @returns {{safe: boolean, reasons: {ingredient: string, allergen: string, path: string[]}[]}}
 */
export function checkDish(dish, ingredientsById, forbidden, bannedById = new Map()) {
  const banned = new Set(forbidden);
  const reasons = [];

  // path — назви продуктів від страви до поточного; visiting — вузли цього шляху
  const visit = (id, path, visiting) => {
    const ingredient = ingredientsById.get(id);
    const name = ingredient?.name ?? `інгредієнт №${id}`;
    const currentPath = [...path, name];
    const addReason = (allergen) => reasons.push({ ingredient: name, allergen, path: currentPath });

    // Немає даних або продукт містить сам себе: склад перевірити неможливо
    if (!ingredient || !ingredient.compositionKnown || visiting.has(id)) {
      addReason('unknown');
      return;
    }

    ingredient.allergens.filter((a) => banned.has(a)).forEach(addReason);
    if (bannedById.has(id)) addReason(bannedById.get(id));

    visiting.add(id);
    for (const partId of ingredient.partIds) visit(partId, currentPath, visiting);
    visiting.delete(id);
  };

  for (const item of dish.items) visit(item.ingredientId, [], new Set());

  return { safe: reasons.length === 0, reasons };
}

/**
 * Копія страви без необовʼязкових інгредієнтів, заборонених користувачу.
 * removed: їхні назви. Основні інгредієнти лишаються, тож checkDish їх відхилить.
 */
export function withoutBanned(dish, ingredientsById, forbidden, bannedById) {
  const removed = [...(dish.removed ?? [])];
  const items = dish.items.filter((item) => {
    if (!item.optional) return true;
    if (checkDish({ items: [item] }, ingredientsById, forbidden, bannedById).safe) return true;
    removed.push(ingredientsById.get(item.ingredientId).name);
    return false;
  });
  return { ...dish, items, removed };
}
