import { beforeEach, describe, expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

interface QueryCall {
  where?: SQL;
  limit?: number;
  offset?: number;
}

// Stands in for the query builder: each select resolves with the next queued result.
const fake = vi.hoisted(() => {
  const state = { results: [] as unknown[][], calls: [] as QueryCall[] };
  function select() {
    const call: QueryCall = {};
    state.calls.push(call);
    const rows = state.results.shift() ?? [];
    const query = {
      from: () => query,
      innerJoin: () => query,
      orderBy: () => query,
      where: (condition: SQL) => {
        call.where = condition;
        return query;
      },
      limit: (value: number) => {
        call.limit = value;
        return query;
      },
      offset: (value: number) => {
        call.offset = value;
        return query;
      },
      then: (resolve: (value: unknown[]) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(rows).then(resolve, reject),
    };
    return query;
  }
  return { state, select };
});

vi.mock("@/db", () => ({ db: { select: fake.select, selectDistinct: fake.select } }));

import { getExpiringItemNames, searchRecipes, suggestRecipes } from "./recipes";

const dialect = new PgDialect();
const params = (call: QueryCall) => dialect.sqlToQuery(call.where!).params;

function recipeRow(id: number, name: string) {
  return {
    id,
    name,
    description: null,
    instructions: null,
    prepTimeMinutes: null,
    cookTimeMinutes: null,
    servings: null,
    imageUrl: null,
    cuisine: null,
    category: null,
    sourceUrl: null,
  };
}

function ingredientRow(id: number, recipeId: number, ingredientName: string) {
  return { id, recipeId, ingredientName, quantity: null, unit: null };
}

const baseQuery = {
  search: null,
  cuisine: null,
  category: null,
  maxMinutes: null,
  sort: "relevance" as const,
  offset: 0,
};

beforeEach(() => {
  fake.state.results = [];
  fake.state.calls = [];
});

describe("getExpiringItemNames", () => {
  it("uses the date in the user's time zone, not the server's", async () => {
    // 6pm on Nov 14 in Los Angeles is already Nov 15 in UTC.
    const now = new Date("2026-11-15T02:00:00Z");
    fake.state.results = [
      [
        { name: "Yesterday's leftovers", expirationDate: "2026-11-13", timeZone: "America/Los_Angeles" },
        { name: "Milk", expirationDate: "2026-11-14", timeZone: "America/Los_Angeles" },
        { name: "Spinach", expirationDate: "2026-11-19", timeZone: "America/Los_Angeles" },
        { name: "Yogurt", expirationDate: "2026-11-20", timeZone: "America/Los_Angeles" },
      ],
    ];

    expect(await getExpiringItemNames("user-1", now)).toEqual(["Milk", "Spinach"]);
    expect(params(fake.state.calls[0])).toEqual(["user-1", "active", "2026-11-14", "2026-11-21"]);
  });

  it("falls back to the default zone until the browser has reported one", async () => {
    const now = new Date("2026-11-15T02:00:00Z"); // 9pm on Nov 14 in New York
    fake.state.results = [[{ name: "Milk", expirationDate: "2026-11-14", timeZone: null }]];
    expect(await getExpiringItemNames("user-1", now)).toEqual(["Milk"]);
  });
});

describe("searchRecipes", () => {
  it("lists recipes that use expiring items first, then fills the page by name", async () => {
    fake.state.results = [
      [
        { recipeId: 3, recipeName: "Omelette", ingredientName: "Eggs" },
        { recipeId: 5, recipeName: "Custard", ingredientName: "Eggs" },
        { recipeId: 5, recipeName: "Custard", ingredientName: "Whole Milk" },
        { recipeId: 9, recipeName: "Moussaka", ingredientName: "Eggplant" },
      ],
      [{ value: 4 }],
      [{ id: 1 }, { id: 9 }],
      [recipeRow(9, "Moussaka"), recipeRow(1, "Apple Pie"), recipeRow(3, "Omelette"), recipeRow(5, "Custard")],
      [
        ingredientRow(10, 5, "Eggs"),
        ingredientRow(11, 5, "Whole Milk"),
        ingredientRow(12, 3, "Eggs"),
        ingredientRow(13, 9, "Eggplant"),
      ],
    ];

    const result = await searchRecipes("user-1", baseQuery, ["eggs", "milk"]);

    expect(result.total).toBe(4);
    expect(result.recipes.map((recipe) => [recipe.id, recipe.matchCount])).toEqual([
      [5, 2],
      [3, 1],
      [1, 0],
      [9, 0],
    ]);
    expect(result.recipes[0].matchingIngredients).toEqual(["Eggs", "Whole Milk"]);
    expect(result.recipes[0].ingredients.map((ingredient) => ingredient.id)).toEqual([10, 11]);

    const others = fake.state.calls[2];
    expect(others.limit).toBe(78);
    expect(others.offset).toBe(0);
    expect(params(others)).toEqual(expect.arrayContaining([5, 3]));
  });

  it("continues the alphabetical remainder on later pages", async () => {
    fake.state.results = [
      [{ recipeId: 3, recipeName: "Omelette", ingredientName: "Eggs" }],
      [{ value: 200 }],
      [{ id: 7 }],
      [recipeRow(7, "Ratatouille")],
      [],
    ];

    const result = await searchRecipes("user-1", { ...baseQuery, offset: 80 }, ["eggs"]);

    expect(result.recipes.map((recipe) => recipe.id)).toEqual([7]);
    expect(fake.state.calls[2].limit).toBe(80);
    expect(fake.state.calls[2].offset).toBe(79);
  });

  it("skips ingredient matching when sorting by name", async () => {
    fake.state.results = [[{ value: 1 }], [{ id: 2 }], [recipeRow(2, "Bread")], [ingredientRow(20, 2, "Eggs")]];

    const result = await searchRecipes("user-1", { ...baseQuery, sort: "name" }, ["eggs"]);

    expect(fake.state.calls).toHaveLength(4);
    expect(result.recipes.map((recipe) => [recipe.id, recipe.matchCount])).toEqual([[2, 1]]);
  });

  it("searches for plural spellings of singularized item names", async () => {
    fake.state.results = [[], [{ value: 0 }], []];
    await searchRecipes("user-1", baseQuery, ["Strawberries"]);
    expect(params(fake.state.calls[0])).toEqual(
      expect.arrayContaining(["%strawberry%", "%strawberries%"])
    );
  });
});

describe("suggestRecipes", () => {
  it("returns the best matches without loading unmatched recipes", async () => {
    fake.state.results = [
      [
        { recipeId: 3, recipeName: "Omelette", ingredientName: "Eggs" },
        { recipeId: 5, recipeName: "Custard", ingredientName: "Eggs" },
        { recipeId: 5, recipeName: "Custard", ingredientName: "Milk" },
      ],
      [recipeRow(5, "Custard")],
      [ingredientRow(10, 5, "Eggs"), ingredientRow(11, 5, "Milk")],
    ];

    const suggestions = await suggestRecipes("user-1", ["eggs", "milk"], 1);

    expect(suggestions.map((recipe) => recipe.id)).toEqual([5]);
    expect(params(fake.state.calls[1])).toEqual([5]);
  });

  it("makes no queries without anything to match", async () => {
    expect(await suggestRecipes("user-1", [], 12)).toEqual([]);
    expect(fake.state.calls).toHaveLength(0);
  });
});
