import { describe, expect, it } from "vitest";
import {
  countExpiringMatches,
  ingredientSearchTerms,
  normalizeIngredientName,
  rankRecipeMatches,
} from "./recipe-matching";

describe("normalizeIngredientName", () => {
  it("strips quantities, units, fillers, and punctuation, then singularizes", () => {
    expect(normalizeIngredientName("2 cups fresh Spinach, chopped")).toBe("spinach");
    expect(normalizeIngredientName("1/2 lb boneless chicken breasts")).toBe("chicken breast");
    expect(normalizeIngredientName("Eggs")).toBe("egg");
    expect(normalizeIngredientName("Tomatoes")).toBe("tomato");
    expect(normalizeIngredientName("Strawberries")).toBe("strawberry");
    expect(normalizeIngredientName("Salt to taste")).toBe("salt");
    expect(normalizeIngredientName("Chicken (boneless)")).toBe("chicken");
    expect(normalizeIngredientName("Crème brûlée")).toBe("crème brûlée");
  });

  it("only rewrites word endings that are really plurals", () => {
    expect(normalizeIngredientName("Mince pies")).toBe("mince pie");
    expect(normalizeIngredientName("Black olives")).toBe("black olive");
    expect(normalizeIngredientName("Chives")).toBe("chive");
    expect(normalizeIngredientName("Cheeses")).toBe("cheese");
    expect(normalizeIngredientName("Bay leaves")).toBe("bay leaf");
    expect(normalizeIngredientName("Peaches")).toBe("peach");
  });
});

describe("countExpiringMatches", () => {
  it("matches on a shared meaningful token, regardless of word order", () => {
    const result = countExpiringMatches(
      ["Boneless Chicken Breast", "Olive Oil", "Salt"],
      ["chicken thighs"]
    );
    expect(result.matchCount).toBe(1);
    expect(result.matchingIngredients).toEqual(["Boneless Chicken Breast"]);
  });

  it("treats plural and descriptor variants as the same ingredient", () => {
    expect(countExpiringMatches(["Fresh Spinach"], ["Baby Spinach"]).matchCount).toBe(1);
    expect(countExpiringMatches(["Whole Milk"], ["milk"]).matchCount).toBe(1);
  });

  it("preserves and matches non-ASCII ingredient names", () => {
    expect(countExpiringMatches(["jalapeño peppers"], ["jalapeño"]).matchCount).toBe(1);
    expect(countExpiringMatches(["青梗菜"], ["青梗菜"]).matchCount).toBe(1);
  });

  it("does not match substrings of unrelated words", () => {
    expect(countExpiringMatches(["Eggplant"], ["eggs"]).matchCount).toBe(0);
    expect(countExpiringMatches(["Rice"], ["ice cream"]).matchCount).toBe(0);
  });

  it("does not match on a shared weak token alone", () => {
    expect(countExpiringMatches(["Garlic Powder"], ["Chili Powder"]).matchCount).toBe(0);
  });

  it("returns zero matches when there are no expiring items", () => {
    expect(countExpiringMatches(["Chicken", "Rice"], [])).toEqual({
      matchCount: 0,
      matchingIngredients: [],
    });
  });
});

describe("ingredientSearchTerms", () => {
  it("returns normalized unique terms suitable for coarse SQL prefilters", () => {
    expect(ingredientSearchTerms(["Fresh Tomatoes", "olive oil", "tomato slices"])).toEqual([
      "tomato",
      "olive",
      "oil",
    ]);
  });

  it("adds the plural spelling when singularizing changed the ending", () => {
    expect(ingredientSearchTerms(["Strawberries"])).toEqual(["strawberry", "strawberries"]);
    expect(ingredientSearchTerms(["Spinach leaves"])).toEqual(["spinach", "leaf", "leaves"]);
  });

  it("finds every stored spelling the matcher accepts", () => {
    const pairs = [
      ["Strawberries", "Strawberries"],
      ["Cherry", "Cherries"],
      ["Bay leaf", "Bay Leaves"],
      ["Eggs", "Egg Yolks"],
      ["Tomatoes", "Tomato Puree"],
      ["Peach", "Peaches"],
    ];
    for (const [pantryItem, storedIngredient] of pairs) {
      expect(countExpiringMatches([storedIngredient], [pantryItem]).matchCount).toBe(1);
      const stored = storedIngredient.toLowerCase();
      expect(ingredientSearchTerms([pantryItem]).some((term) => stored.includes(term))).toBe(true);
    }
  });
});

describe("rankRecipeMatches", () => {
  const hits = [
    { recipeId: 1, recipeName: "Zucchini Bake", ingredientName: "Eggs" },
    { recipeId: 1, recipeName: "Zucchini Bake", ingredientName: "Milk" },
    { recipeId: 2, recipeName: "Apple Cake", ingredientName: "Egg Yolks" },
    { recipeId: 3, recipeName: "Aubergine Curry", ingredientName: "Eggplant" },
    { recipeId: 4, recipeName: "Banana Pancakes", ingredientName: "Whole Milk" },
  ];

  it("orders recipes by how many expiring items they use, then by name", () => {
    expect(rankRecipeMatches(hits, ["eggs", "milk"])).toEqual([1, 2, 4]);
  });

  it("drops candidates that only looked similar to an expiring item", () => {
    expect(rankRecipeMatches(hits, ["eggs"])).toEqual([2, 1]);
    expect(rankRecipeMatches(hits, [])).toEqual([]);
  });
});
