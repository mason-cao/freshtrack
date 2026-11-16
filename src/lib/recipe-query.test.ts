import { describe, expect, it } from "vitest";
import { parseRecipeQuery, totalTimeMinutes } from "./recipe-query";

function query(search: string): URLSearchParams {
  return new URLSearchParams(search);
}

describe("parseRecipeQuery", () => {
  it("parses and trims all supported params", () => {
    expect(
      parseRecipeQuery(query("search=  pasta &cuisine=Italian&category=Seafood&maxMinutes=30&sort=name"))
    ).toEqual({
      search: "pasta",
      cuisine: "Italian",
      category: "Seafood",
      maxMinutes: 30,
      sort: "name",
      offset: 0,
    });
  });

  it("defaults to relevance sort and nulls out empty or invalid values", () => {
    expect(parseRecipeQuery(query(""))).toEqual({
      search: null,
      cuisine: null,
      category: null,
      maxMinutes: null,
      sort: "relevance",
      offset: 0,
    });
    expect(parseRecipeQuery(query("maxMinutes=0&search=%20%20&sort=bogus")).maxMinutes).toBeNull();
    expect(parseRecipeQuery(query("maxMinutes=abc")).maxMinutes).toBeNull();
    expect(parseRecipeQuery(query("sort=bogus")).sort).toBe("relevance");
  });

  it("parses a non-negative result offset for progressive loading", () => {
    expect(parseRecipeQuery(query("offset=80")).offset).toBe(80);
    expect(parseRecipeQuery(query("offset=-1")).offset).toBe(0);
    expect(parseRecipeQuery(query("offset=abc")).offset).toBe(0);
    expect(parseRecipeQuery(query("offset=1e9")).offset).toBe(0);
    expect(parseRecipeQuery(query("offset=999999999")).offset).toBe(2_000);
  });

  it("caps maximum cooking time to one day", () => {
    expect(parseRecipeQuery(query("maxMinutes=999999")).maxMinutes).toBe(1_440);
    expect(parseRecipeQuery(query("maxMinutes=12minutes")).maxMinutes).toBeNull();
  });
});

describe("totalTimeMinutes", () => {
  it("adds known times and reports recipes without time data as unknown", () => {
    expect(totalTimeMinutes({ prepTimeMinutes: 20, cookTimeMinutes: 90 })).toBe(110);
    expect(totalTimeMinutes({ prepTimeMinutes: null, cookTimeMinutes: 15 })).toBe(15);
    expect(totalTimeMinutes({ prepTimeMinutes: null, cookTimeMinutes: null })).toBeNull();
  });
});
