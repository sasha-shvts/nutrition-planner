// Рецепт під людину. У тексті трапляються вставки {Цибуля=з цибулею~без неї}: береться перший
// варіант, усі продукти якого лишилися в страві, інакше останній (без «=»).
const pick = (removed) => (_, body) => {
  for (const variant of body.split('~')) {
    const at = variant.indexOf('=');
    if (at < 0) return variant;
    if (!variant.slice(0, at).split('+').some((name) => removed.includes(name))) {
      return variant.slice(at + 1);
    }
  }
  return '';
};

/** Пронумеровані кроки без прибраних продуктів; крок, що спорожнів, зникає */
export function renderSteps(steps, removed = []) {
  return steps
    .split('\n')
    .map((line) =>
      line.replace(/^\d+\. /, '').replace(/\.$/, '')
        .replace(/\{([^}]*)\}/g, pick(removed))
        .replace(/ {2,}/g, ' '))
    .filter(Boolean)
    .map((step, i) => `${i + 1}. ${step}.`)
    .join('\n');
}
