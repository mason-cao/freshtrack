import { describe, expect, it } from "vitest";
import { getFoodImage, getHeroImage, getRecipeImage } from "./food-images";

const PHOTO = {
  pea: "photo-1576045057995",
  pear: "photo-1568702846914",
  peach: "photo-1595708684082",
  pineapple: "photo-1550828520",
  popcorn: "photo-1558961363",
  peanutButter: "photo-1587049352846",
  almondMilk: "photo-1600788886242",
  grilledCheese: "photo-1528735602780",
  steak: "photo-1604503468506",
  egg: "photo-1518569656558",
  berries: "photo-1498557850523",
  milk: "photo-1563636619",
  fallback: "photo-1606787366850",
};

describe("getFoodImage", () => {
  it("prefers the most specific food name over a shorter one it contains", () => {
    expect(getFoodImage("Pear")).toContain(PHOTO.pear);
    expect(getFoodImage("Peaches")).toContain(PHOTO.peach);
    expect(getFoodImage("Pineapple")).toContain(PHOTO.pineapple);
    expect(getFoodImage("Popcorn")).toContain(PHOTO.popcorn);
    expect(getFoodImage("Peanut butter")).toContain(PHOTO.peanutButter);
    expect(getFoodImage("Unsweetened almond milk")).toContain(PHOTO.almondMilk);
  });

  it("matches whole words and their plurals, not letters inside other words", () => {
    expect(getFoodImage("Sweet peas")).toContain(PHOTO.pea);
    expect(getFoodImage("Ribeye steak")).toContain(PHOTO.steak);
    expect(getFoodImage("Hard-boiled eggs")).toContain(PHOTO.egg);
    expect(getFoodImage("Licorice")).toContain(PHOTO.fallback);
  });

  it("treats descriptors such as frozen as a last resort", () => {
    expect(getFoodImage("Frozen peas")).toContain(PHOTO.pea);
    expect(getFoodImage("Frozen dumplings")).toContain(PHOTO.berries);
  });

  it("falls back to the category image, then the default", () => {
    expect(getFoodImage("Kefir", "Dairy")).toContain(PHOTO.milk);
    expect(getFoodImage("Kefir")).toContain(PHOTO.fallback);
  });
});

describe("recipe and hero images", () => {
  it("finds multi-word dish names", () => {
    expect(getRecipeImage("Grilled Cheese Sandwich")).toContain(PHOTO.grilledCheese);
  });

  it("requests a larger crop for hero images", () => {
    expect(getHeroImage("Pear")).toContain("w=1500&h=1200");
  });
});
