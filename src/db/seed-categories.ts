import "./local-env";
import { categorySeedData } from "./categories";
import { db } from "./index";
import * as schema from "./schema";
import { runScript, syncIdSequence } from "./script";

runScript(async () => {
  console.log("Seeding global categories...");

  for (const { id, ...fields } of categorySeedData) {
    await db
      .insert(schema.categories)
      .values({ id, ...fields })
      .onConflictDoUpdate({ target: schema.categories.id, set: fields });
  }
  await syncIdSequence("categories");

  console.log(`Done. Seeded ${categorySeedData.length} global categories.`);
});
