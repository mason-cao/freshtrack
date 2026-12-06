import { describe, expect, it } from "vitest";
import { DEFAULT_RECIPE_FILTERS, parseRecipeQuery, recipeQueryParams, totalTimeMinutes } from "./recipe-query";

function query(search: string): URLSearchParams {
  return new URLSearchParams(search);
}

describe("parseRecipeQuery", () => {
  it("parses and trims all supported params", () => {
    expect(
      parseRecipeQuery(query("search=  pasta &cuisine=Italian&category=Seafood&sort=name"))
    ).toEqual({
      search: "pasta",
      cuisine: "Italian",
      category: "Seafood",
      sort: "name",
      offset: 0,
    });
  });

  it("defaults to relevance sort and nulls out empty or invalid values", () => {
    expect(parseRecipeQuery(query(""))).toEqual({
      search: null,
      cuisine: null,
      category: null,
      sort: "relevance",
      offset: 0,
    });
    expect(parseRecipeQuery(query("search=%20%20")).search).toBeNull();
    expect(parseRecipeQuery(query("sort=bogus")).sort).toBe("relevance");
  });

  it("parses a non-negative result offset for progressive loading", () => {
    expect(parseRecipeQuery(query("offset=80")).offset).toBe(80);
    expect(parseRecipeQuery(query("offset=-1")).offset).toBe(0);
    expect(parseRecipeQuery(query("offset=abc")).offset).toBe(0);
    expect(parseRecipeQuery(query("offset=1e9")).offset).toBe(0);
    expect(parseRecipeQuery(query("offset=999999999")).offset).toBe(2_000);
  });
});

describe("totalTimeMinutes", () => {
  it("adds known times and reports recipes without time data as unknown", () => {
    expect(totalTimeMinutes({ prepTimeMinutes: 20, cookTimeMinutes: 90 })).toBe(110);
    expect(totalTimeMinutes({ prepTimeMinutes: null, cookTimeMinutes: 15 })).toBe(15);
    expect(totalTimeMinutes({ prepTimeMinutes: null, cookTimeMinutes: null })).toBeNull();
  });
});

describe("recipeQueryParams", () => {
  it("sends only the sort for the opening query", () => {
    expect(recipeQueryParams(DEFAULT_RECIPE_FILTERS, 0).toString()).toBe("sort=relevance");
  });

  it("includes the filters that are set and a non-zero offset", () => {
    const params = recipeQueryParams({ search: "soup", cuisine: "Thai", category: null, sort: "name" }, 48);
    expect(params.toString()).toBe("search=soup&cuisine=Thai&sort=name&offset=48");
    expect(parseRecipeQuery(params)).toEqual({
      search: "soup", cuisine: "Thai", category: null, sort: "name", offset: 48,
    });
  });
});
