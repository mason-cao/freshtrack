// The data a signed-in page opens with, loaded on the server in the same
// shapes the matching API routes return, which the pages use for later reloads.
import { listActiveItems } from "@/db/items";
import { getExpiringItemNames, getRecipeFacets, getRecipeResults, suggestRecipes } from "@/db/recipes";
import { getStatsSummary } from "@/db/stats";
import type { PantryItem } from "@/lib/pantry";
import { DEFAULT_RECIPE_FILTERS, parseRecipeQuery, recipeQueryParams } from "@/lib/recipe-query";
import { RECIPE_SUGGESTION_LIMIT } from "@/lib/recipe-results";
import type { Recipe, RecipeCatalogData } from "@/lib/recipes";
import type { StatsSummary } from "@/lib/stats-summary";

export interface DashboardData {
  items: PantryItem[];
  stats: StatsSummary;
  recipe: Recipe | null;
}

/** GET /api/items, /api/stats and /api/recipes/suggestions?limit=1 together. */
export async function getDashboardData(userId: string): Promise<DashboardData> {
  const [items, stats, recipes] = await Promise.all([
    listActiveItems(userId),
    getStatsSummary(userId),
    getExpiringItemNames(userId).then((names) => suggestRecipes(userId, names, 1)),
  ]);
  return { items, stats, recipe: recipes[0] ?? null };
}

/** The suggestions, filter options and first page of results for the opening query. */
export async function getRecipeCatalogData(userId: string): Promise<RecipeCatalogData> {
  const expiringNames = await getExpiringItemNames(userId);
  const openingQuery = parseRecipeQuery(recipeQueryParams(DEFAULT_RECIPE_FILTERS, 0));
  const [suggestions, facets, results] = await Promise.all([
    suggestRecipes(userId, expiringNames, RECIPE_SUGGESTION_LIMIT),
    getRecipeFacets(userId),
    getRecipeResults(userId, openingQuery, expiringNames),
  ]);
  return { suggestions, facets, results };
}
