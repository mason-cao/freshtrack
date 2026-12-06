// Parsing for the recipe catalog's query string.

export interface RecipeQuery {
  search: string | null;
  cuisine: string | null;
  category: string | null;
  sort: "relevance" | "name";
  offset: number;
}

const MAX_TEXT_LENGTH = 80;
export const MAX_RECIPE_QUERY_OFFSET = 2_000;

function cleanText(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, MAX_TEXT_LENGTH) : null;
}

export function parseRecipeQuery(params: URLSearchParams): RecipeQuery {
  const offsetRaw = params.get("offset");
  const offsetNumber =
    offsetRaw && /^\d+$/.test(offsetRaw) ? Number(offsetRaw) : Number.NaN;

  return {
    search: cleanText(params.get("search")),
    cuisine: cleanText(params.get("cuisine")),
    category: cleanText(params.get("category")),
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
