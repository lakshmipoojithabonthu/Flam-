export function normalizeRecipe(rawRecipe) {
  if (!rawRecipe || typeof rawRecipe !== 'object') {
    throw new Error('The recipe response was empty.');
  }

  const title = typeof rawRecipe.title === 'string' && rawRecipe.title.trim()
    ? rawRecipe.title.trim()
    : 'A simple recipe';
  const description = typeof rawRecipe.description === 'string' && rawRecipe.description.trim()
    ? rawRecipe.description.trim()
    : 'A practical dish built from your ingredients.';

  const servings = Number(rawRecipe.servings);
  const baseServings = Number.isFinite(servings) && servings > 0 ? servings : 2;

  const ingredients = Array.isArray(rawRecipe.ingredients)
    ? rawRecipe.ingredients
        .map((item) => {
          if (typeof item === 'string') {
            return { name: item, amount: '1', unit: 'item', notes: '' };
          }
          if (item && typeof item === 'object') {
            return {
              name: typeof item.name === 'string' ? item.name : 'Ingredient',
              amount: typeof item.amount === 'string' ? item.amount : '1',
              unit: typeof item.unit === 'string' ? item.unit : 'item',
              notes: typeof item.notes === 'string' ? item.notes : ''
            };
          }
          return null;
        })
        .filter(Boolean)
    : [];

  const steps = Array.isArray(rawRecipe.steps)
    ? rawRecipe.steps
        .map((step) => {
          if (typeof step === 'string') {
            return { title: 'Step', detail: step };
          }
          if (step && typeof step === 'object') {
            return {
              title: typeof step.title === 'string' ? step.title : 'Step',
              detail: typeof step.detail === 'string' ? step.detail : 'Keep going.'
            };
          }
          return null;
        })
        .filter(Boolean)
    : [];

  const swaps = Array.isArray(rawRecipe.swaps)
    ? rawRecipe.swaps
        .map((swap) => {
          if (swap && typeof swap === 'object') {
            return {
              ingredient: typeof swap.ingredient === 'string' ? swap.ingredient : 'ingredient',
              replacement: typeof swap.replacement === 'string' ? swap.replacement : 'something similar',
              reason: typeof swap.reason === 'string' ? swap.reason : 'Swap for availability.'
            };
          }
          return null;
        })
        .filter(Boolean)
    : [];

  if (!ingredients.length || !steps.length) {
    throw new Error('The model returned an incomplete recipe.');
  }

  return {
    title,
    description,
    baseServings,
    ingredients,
    steps,
    swaps
  };
}

export function scaleIngredientAmount(amount, ratio) {
  if (typeof amount !== 'string' || !amount.trim()) {
    return amount;
  }

  const numericMatch = amount.trim().match(/(-?\d+(?:\.\d+)?)/);
  if (!numericMatch) {
    return amount;
  }

  const numericValue = Number(numericMatch[1]);
  const scaled = Number((numericValue * ratio).toFixed(2));
  const remainder = amount.trim().replace(numericMatch[1], '');
  return `${scaled}${remainder}`.trim();
}
