// Shared plumbing for the one-off tsx database scripts. Each script imports
// ./local-env first so DATABASE_URL is loaded before ./index reads it.
import { sql } from "drizzle-orm";
import { closeDb, db } from "./index";

/** Run a script, mark the process as failed if it throws, and always close the pool. */
export function runScript(main: () => Promise<void>): void {
  main()
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(closeDb);
}

/** Move a serial id sequence past rows that were inserted with explicit ids. */
export async function syncIdSequence(table: "categories" | "recipes" | "recipe_ingredients") {
  await db.execute(sql`
    SELECT setval(
      pg_get_serial_sequence(${table}, 'id'),
      (SELECT COALESCE(MAX(id), 1) FROM ${sql.identifier(table)}),
      true
    )
  `);
}
