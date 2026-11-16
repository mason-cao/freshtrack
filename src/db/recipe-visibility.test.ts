import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { visibleRecipeWhere } from "./recipe-visibility";

describe("visibleRecipeWhere", () => {
  it("limits recipes to the global catalog and the current user's own", () => {
    const query = new PgDialect().sqlToQuery(visibleRecipeWhere("user-1")!);
    expect(query.sql).toBe('("recipes"."user_id" is null or "recipes"."user_id" = $1)');
    expect(query.params).toEqual(["user-1"]);
  });
});
