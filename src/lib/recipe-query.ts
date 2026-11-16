// Parsing for the recipe catalog's query string.

export interface RecipeQuery {
  search: string | null;
  cuisine: string | null;
  category: string | null;
  maxMinutes: number | null;
  sort: "relevance" | "name";
  offset: number;
}

const MAX_TEXT_LENGTH = 80;
export const MAX_RECIPE_QUERY_MINUTES = 24 * 60;
export const MAX_RECIPE_QUERY_OFFSET = 2_000;

function cleanText(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, MAX_TEXT_LENGTH) : null;
}

export function parseRecipeQuery(params: URLSearchParams): RecipeQuery {
  const maxRaw = params.get("maxMinutes");
  const offsetRaw = params.get("offset");
  const maxNumber = maxRaw && /^\d+$/.test(maxRaw) ? Number(maxRaw) : Number.NaN;
  const offsetNumber =
    offsetRaw && /^\d+$/.test(offsetRaw) ? Number(offsetRaw) : Number.NaN;

  return {
    search: cleanText(params.get("search")),
    cuisine: cleanText(params.get("cuisine")),
    category: cleanText(params.get("category")),
    maxMinutes:
      Number.isSafeInteger(maxNumber) && maxNumber > 0
        ? Math.min(maxNumber, MAX_RECIPE_QUERY_MINUTES)
        : null,
    sort: params.get("sort") === "name" ? "name" : "relevance",
    offset:
      Number.isSafeInteger(offsetNumber) && offsetNumber > 0
        ? Math.min(offsetNumber, MAX_RECIPE_QUERY_OFFSET)
        : 0,
  };
}

/** Total known prep+cook time, or null when the recipe has no time data. */
export function totalTimeMinutes(recipe: {
  prepTimeMinutes: number | null;
  cookTimeMinutes: number | null;
}): number | null {
  if (recipe.prepTimeMinutes == null && recipe.cookTimeMinutes == null) return null;
  return (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0);
}
