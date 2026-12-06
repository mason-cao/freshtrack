import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  listActiveItems: vi.fn(),
  getStatsSummary: vi.fn(),
  getExpiringItemNames: vi.fn(),
  suggestRecipes: vi.fn(),
  getRecipeFacets: vi.fn(),
  getRecipeResults: vi.fn(),
}));
vi.mock("@/db/items", () => ({ listActiveItems: mocks.listActiveItems }));
vi.mock("@/db/stats", () => ({ getStatsSummary: mocks.getStatsSummary }));
vi.mock("@/db/recipes", () => ({
  getExpiringItemNames: mocks.getExpiringItemNames,
  suggestRecipes: mocks.suggestRecipes,
  getRecipeFacets: mocks.getRecipeFacets,
  getRecipeResults: mocks.getRecipeResults,
}));

import { parseRecipeQuery } from "@/lib/recipe-query";
import { RECIPE_SUGGESTION_LIMIT } from "@/lib/recipe-results";
import { getDashboardData, getRecipeCatalogData } from "./page-data";

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset();
  mocks.getExpiringItemNames.mockResolvedValue(["spinach"]);
});

describe("getDashboardData", () => {
  it("matches the dashboard's three requests, with one suggestion", async () => {
    mocks.listActiveItems.mockResolvedValue([{ id: 1 }]);
    mocks.getStatsSummary.mockResolvedValue({ totals: {} });
    mocks.suggestRecipes.mockResolvedValue([{ id: 7 }, { id: 8 }]);

    expect(await getDashboardData("user-1")).toEqual({
      items: [{ id: 1 }],
      stats: { totals: {} },
      recipe: { id: 7 },
    });
    expect(mocks.suggestRecipes).toHaveBeenCalledWith("user-1", ["spinach"], 1);
  });

  it("has no recipe when nothing matches", async () => {
    mocks.suggestRecipes.mockResolvedValue([]);
    expect((await getDashboardData("user-1")).recipe).toBeNull();
  });
});

describe("getRecipeCatalogData", () => {
  it("loads what the Recipes page requests when it opens", async () => {
    mocks.suggestRecipes.mockResolvedValue([]);
    mocks.getRecipeFacets.mockResolvedValue({ cuisines: [], categories: [] });
    mocks.getRecipeResults.mockResolvedValue({ recipes: [], total: 0, limit: 24, offset: 0 });

    await getRecipeCatalogData("user-1");

    expect(mocks.suggestRecipes).toHaveBeenCalledWith("user-1", ["spinach"], RECIPE_SUGGESTION_LIMIT);
    expect(mocks.getRecipeResults).toHaveBeenCalledWith(
      "user-1",
      parseRecipeQuery(new URLSearchParams("sort=relevance")),
      ["spinach"]
    );
  });
});
