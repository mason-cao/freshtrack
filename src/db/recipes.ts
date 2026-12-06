import { and, asc, count, eq, gte, ilike, inArray, isNotNull, lte, notInArray, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { visibleRecipeWhere } from "@/db/recipe-visibility";
import { items, recipeIngredients, recipes, users } from "@/db/schema";
import {
  countExpiringMatches,
  ingredientSearchTerms,
  rankRecipeMatches,
  type IngredientHit,
} from "@/lib/recipe-matching";
import type { RecipeQuery } from "@/lib/recipe-query";
import { RECIPE_RESULT_LIMIT, facetValues } from "@/lib/recipe-results";
import type { Recipe, RecipeFacets, RecipeIngredient, RecipeResultsResponse } from "@/lib/recipes";
import { addDaysToDate, localDateAndHour, resolveTimeZone } from "@/lib/time-zone";

/** Recipes are matched against items expiring today through this many days out. */
export const EXPIRING_WINDOW_DAYS = 5;
const MAX_SEARCH_TERMS = 96;

const recipeColumns = {
  id: recipes.id,
  name: recipes.name,
  description: recipes.description,
  instructions: recipes.instructions,
  prepTimeMinutes: recipes.prepTimeMinutes,
  cookTimeMinutes: recipes.cookTimeMinutes,
  servings: recipes.servings,
  imageUrl: recipes.imageUrl,
  cuisine: recipes.cuisine,
  category: recipes.category,
  sourceUrl: recipes.sourceUrl,
};

// Escape LIKE wildcards so user text is matched literally.
function likePattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/**
 * Names of the user's active items expiring from today through
 * EXPIRING_WINDOW_DAYS, where "today" is the date in the user's time zone
 * rather than the server's.
 */
export async function getExpiringItemNames(userId: string, now = new Date()): Promise<string[]> {
  // A local date is never more than a day from the UTC date, so fetch that
  // slightly wider range and trim it once the user's zone is known.
  const utcToday = now.toISOString().slice(0, 10);
  const rows = await db
    .select({ name: items.name, expirationDate: items.expirationDate, timeZone: users.timeZone })
    .from(items)
    .innerJoin(users, eq(users.id, items.userId))
    .where(
      and(
        eq(items.userId, userId),
        eq(items.status, "active"),
        gte(items.expirationDate, addDaysToDate(utcToday, -1)),
        lte(items.expirationDate, addDaysToDate(utcToday, EXPIRING_WINDOW_DAYS + 1))
      )
    );
  if (rows.length === 0) return [];

  const today = localDateAndHour(now, resolveTimeZone(rows[0].timeZone)).date;
  const lastDay = addDaysToDate(today, EXPIRING_WINDOW_DAYS);
  return rows
    .filter((row) => row.expirationDate >= today && row.expirationDate <= lastDay)
    .map((row) => row.name);
}

function recipeConditions(userId: string, query: RecipeQuery): SQL | undefined {
  const conditions: (SQL | undefined)[] = [visibleRecipeWhere(userId)];

  if (query.search) {
    const pattern = likePattern(query.search);
    conditions.push(or(ilike(recipes.name, pattern), ilike(recipes.description, pattern)));
  }
  if (query.cuisine) conditions.push(eq(recipes.cuisine, query.cuisine));
  if (query.category) conditions.push(eq(recipes.category, query.category));

  return and(...conditions);
}

/**
 * Ingredient rows, from recipes passing `where`, that could match one of the
 * given item names. Deliberately loose (substring search); rankRecipeMatches
 * applies the real matching rules to these rows.
 */
async function findIngredientHits(names: string[], where: SQL | undefined): Promise<IngredientHit[]> {
  const terms = ingredientSearchTerms(names).slice(0, MAX_SEARCH_TERMS);
  if (terms.length === 0) return [];

  return db
    .select({
      recipeId: recipes.id,
      recipeName: recipes.name,
      ingredientName: recipeIngredients.ingredientName,
    })
    .from(recipeIngredients)
    .innerJoin(recipes, eq(recipes.id, recipeIngredients.recipeId))
    .where(
      and(where, or(...terms.map((term) => ilike(recipeIngredients.ingredientName, likePattern(term)))))
    );
}

/** Full recipes for `ids`, in that order, annotated with their expiring-item matches. */
async function loadRecipes(ids: number[], expiringNames: string[]): Promise<Recipe[]> {
  if (ids.length === 0) return [];

  const [rows, ingredientRows] = await Promise.all([
    db.select(recipeColumns).from(recipes).where(inArray(recipes.id, ids)),
    db
      .select({
        id: recipeIngredients.id,
        recipeId: recipeIngredients.recipeId,
        ingredientName: recipeIngredients.ingredientName,
        quantity: recipeIngredients.quantity,
        unit: recipeIngredients.unit,
      })
      .from(recipeIngredients)
      .where(inArray(recipeIngredients.recipeId, ids))
      .orderBy(asc(recipeIngredients.id)),
  ]);

  const rowsById = new Map(rows.map((row) => [row.id, row]));
  const ingredientsByRecipe = new Map<number, RecipeIngredient[]>();
  for (const { recipeId, ...ingredient } of ingredientRows) {
    const list = ingredientsByRecipe.get(recipeId);
    if (list) list.push(ingredient);
    else ingredientsByRecipe.set(recipeId, [ingredient]);
  }

  return ids.flatMap((id) => {
    const row = rowsById.get(id);
    if (!row) return [];
    const ingredients = ingredientsByRecipe.get(id) ?? [];
    const matches = countExpiringMatches(
      ingredients.map((ingredient) => ingredient.ingredientName),
      expiringNames
    );
    return [{ ...row, ingredients, ...matches }];
  });
}

/**
 * Recipes the user can see that use the most of the given ingredient names,
 * best match first. Shared by the Use It Up suggestions and reminder emails.
 */
export async function suggestRecipes(
  userId: string,
  ingredientNames: string[],
  limit: number
): Promise<Recipe[]> {
  const hits = await findIngredientHits(ingredientNames, visibleRecipeWhere(userId));
  return loadRecipes(rankRecipeMatches(hits, ingredientNames).slice(0, limit), ingredientNames);
}

/**
 * One page of the catalog. "relevance" lists recipes that use the user's
 * expiring items first, most matches first, then everything else by name;
 * "name" is purely alphabetical.
 */
export async function searchRecipes(
  userId: string,
  query: RecipeQuery,
  expiringNames: string[]
): Promise<{ recipes: Recipe[]; total: number }> {
  const where = recipeConditions(userId, query);
  const [hits, totals] = await Promise.all([
    query.sort === "relevance" ? findIngredientHits(expiringNames, where) : [],
    db.select({ value: count() }).from(recipes).where(where),
  ]);

  const matchedIds = rankRecipeMatches(hits, expiringNames);
  const pageIds = matchedIds.slice(query.offset, query.offset + RECIPE_RESULT_LIMIT);

  if (pageIds.length < RECIPE_RESULT_LIMIT) {
    const others = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(and(where, matchedIds.length > 0 ? notInArray(recipes.id, matchedIds) : undefined))
      .orderBy(asc(recipes.name), asc(recipes.id))
      .limit(RECIPE_RESULT_LIMIT - pageIds.length)
      .offset(Math.max(0, query.offset - matchedIds.length));
    pageIds.push(...others.map((row) => row.id));
  }

  return {
    recipes: await loadRecipes(pageIds, expiringNames),
    total: Number(totals[0]?.value ?? 0),
  };
}

/** One page of the catalog, shaped as GET /api/recipes returns it. */
export async function getRecipeResults(
  userId: string,
  query: RecipeQuery,
  expiringNames: string[]
): Promise<RecipeResultsResponse> {
  const { recipes, total } = await searchRecipes(userId, query, expiringNames);
  return { recipes, total, limit: RECIPE_RESULT_LIMIT, offset: query.offset };
}

export async function getRecipeFacets(userId: string): Promise<RecipeFacets> {
  const visible = visibleRecipeWhere(userId);
  const [cuisineRows, categoryRows] = await Promise.all([
    db.selectDistinct({ value: recipes.cuisine }).from(recipes).where(and(visible, isNotNull(recipes.cuisine))),
    db.selectDistinct({ value: recipes.category }).from(recipes).where(and(visible, isNotNull(recipes.category))),
  ]);

  return {
    cuisines: facetValues(cuisineRows.map((row) => row.value)),
    categories: facetValues(categoryRows.map((row) => row.value)),
  };
}
