// One-time bulk import of TheMealDB's free catalog into our recipes tables.
// Idempotent: recipes are upserted on externalId and their ingredient rows are
// replaced, so re-running doesn't duplicate. Production-safe: no destructive
// reset, and recipes are inserted as global (userId: null). Requires the
// external_id unique constraint (migration 0003) to be applied first.
//
//   npm run db:import:recipes

import "./local-env";
import { eq } from "drizzle-orm";
import { db } from "./index";
import * as schema from "./schema";
import { parseMeal, type ParsedRecipe, type RawMeal } from "./mealdb-parse";
import { runScript } from "./script";
import { readLimitedJsonBody } from "../lib/request-body";
import { PRODUCTION_SITE_URL } from "../lib/site-url";

const SEARCH_URL = "https://www.themealdb.com/api/json/v1/1/search.php?f=";
const USER_AGENT = `FreshTrack/1.0 (${PRODUCTION_SITE_URL})`;
const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");
const MAX_MEALDB_RESPONSE_BYTES = 2 * 1024 * 1024;

async function fetchMealsForLetter(letter: string): Promise<RawMeal[]> {
  const response = await fetch(`${SEARCH_URL}${letter}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`TheMealDB responded with ${response.status}`);

  const result = await readLimitedJsonBody(response, MAX_MEALDB_RESPONSE_BYTES);
  if (!result.ok) throw new Error(result.error);

  // Letters with no recipes come back as { meals: null }.
  const meals = (result.body as { meals?: RawMeal[] | null } | null)?.meals;
  return Array.isArray(meals) ? meals : [];
}

async function upsertRecipe(parsed: ParsedRecipe): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(schema.recipes)
      .values({
        userId: null,
        name: parsed.name,
        description: parsed.description,
        instructions: parsed.instructions,
        prepTimeMinutes: null,
        cookTimeMinutes: null,
        servings: null,
        imageUrl: parsed.imageUrl,
        cuisine: parsed.cuisine,
        category: parsed.category,
        sourceUrl: parsed.sourceUrl,
        externalId: parsed.externalId,
      })
      .onConflictDoUpdate({
        target: schema.recipes.externalId,
        set: {
          userId: null,
          name: parsed.name,
          description: parsed.description,
          instructions: parsed.instructions,
          imageUrl: parsed.imageUrl,
          cuisine: parsed.cuisine,
          category: parsed.category,
          sourceUrl: parsed.sourceUrl,
        },
      })
      .returning({ id: schema.recipes.id });

    // Replace ingredients atomically so an interrupted import cannot leave a
    // recipe without its ingredient rows.
    await tx
      .delete(schema.recipeIngredients)
      .where(eq(schema.recipeIngredients.recipeId, row.id));
    await tx.insert(schema.recipeIngredients).values(
      parsed.ingredients.map((ingredient) => ({
        recipeId: row.id,
        ingredientName: ingredient.ingredientName,
        quantity: ingredient.quantity,
        unit: ingredient.unit,
      }))
    );
  });
}

runScript(async () => {
  console.log("Importing recipes from TheMealDB…");
  const seen = new Set<string>();
  const failedLetters: string[] = [];
  let imported = 0;
  let skipped = 0;

  for (const letter of LETTERS) {
    try {
      for (const meal of await fetchMealsForLetter(letter)) {
        const id = (meal.idMeal ?? "").trim();
        if (!id || seen.has(id)) continue;
        seen.add(id);

        const parsed = parseMeal(meal);
        if (!parsed) {
          skipped++;
          continue;
        }
        await upsertRecipe(parsed);
        imported++;
      }
    } catch (error) {
      failedLetters.push(letter);
      console.warn(`  Could not import "${letter}": ${error instanceof Error ? error.message : error}`);
    }
    // Be polite to the free API between requests.
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  console.log(`Done. Imported ${imported} recipes (${skipped} skipped by the quality gate).`);
  if (failedLetters.length > 0) {
    throw new Error(
      `Recipes starting with ${failedLetters.join(", ")} were not imported. Run the import again to pick them up.`
    );
  }
});
