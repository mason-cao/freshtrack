import "./local-env";
import { categorySeedData } from "./categories";
import { getDemoData } from "./demo-data";
import { db } from "./index";
import * as schema from "./schema";
import { runScript, syncIdSequence } from "./script";
import { assertCanRunDestructiveSeed } from "./seed-safety";
import { DEV_BYPASS_USER_ID } from "../lib/dev-bypass";

const DEV_USER_EMAIL = "dev@freshtrack.local";

runScript(async () => {
  assertCanRunDestructiveSeed();
  console.log("Seeding database...");
  const { itemsData, recipesData, wasteLogData } = getDemoData();

  // Children before parents, so no delete trips a foreign key.
  await db.delete(schema.analyticsEvents);
  await db.delete(schema.wasteLog);
  await db.delete(schema.recipeIngredients);
  await db.delete(schema.recipes);
  await db.delete(schema.items);
  await db.delete(schema.accounts);
  await db.delete(schema.sessions);
  await db.delete(schema.verificationTokens);
  await db.delete(schema.users);
  await db.delete(schema.categories);

  await db.insert(schema.users).values({
    id: DEV_BYPASS_USER_ID,
    name: "FreshTrack Dev",
    email: DEV_USER_EMAIL,
  });
  console.log(`  ✓ Dev user seeded (${DEV_USER_EMAIL})`);

  await db.insert(schema.categories).values([...categorySeedData]);
  await syncIdSequence("categories");
  console.log("  ✓ Categories seeded");

  await db
    .insert(schema.items)
    .values(itemsData.map((item) => ({ ...item, userId: DEV_BYPASS_USER_ID })));
  console.log("  ✓ Items seeded");

  for (const { ingredients, ...recipe } of recipesData) {
    const [row] = await db
      .insert(schema.recipes)
      .values({ ...recipe, userId: DEV_BYPASS_USER_ID })
      .returning({ id: schema.recipes.id });
    await db
      .insert(schema.recipeIngredients)
      .values(ingredients.map((ingredient) => ({ ...ingredient, recipeId: row.id })));
  }
  console.log("  ✓ Recipes seeded");

  await db
    .insert(schema.wasteLog)
    .values(wasteLogData.map((entry) => ({ ...entry, userId: DEV_BYPASS_USER_ID })));
  console.log("  ✓ Waste log seeded");

  console.log("Done! Database seeded successfully.");
});
