import "./local-env";
import { eq } from "drizzle-orm";
import { db } from "./index";
import * as schema from "./schema";
import { runScript, syncIdSequence } from "./script";
import { starterRecipeSeedData } from "./starter-recipes";

runScript(async () => {
  console.log("Seeding global starter recipes...");

  for (const { id, ingredients, ...fields } of starterRecipeSeedData) {
    const recipe = { ...fields, userId: null };
    await db.transaction(async (tx) => {
      await tx
        .insert(schema.recipes)
        .values({ id, ...recipe })
        .onConflictDoUpdate({ target: schema.recipes.id, set: recipe });

      await tx.delete(schema.recipeIngredients).where(eq(schema.recipeIngredients.recipeId, id));
      await tx
        .insert(schema.recipeIngredients)
        .values(ingredients.map((ingredient) => ({ ...ingredient, recipeId: id })));
    });
  }
  await syncIdSequence("recipes");
  await syncIdSequence("recipe_ingredients");

  console.log(`Done. Seeded ${starterRecipeSeedData.length} global recipes.`);
});
