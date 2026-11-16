// Ingredient identity uses normalized tokens to avoid matches such as egg/eggplant.

// Measurement words that are never part of an ingredient's identity.
const UNIT_WORDS = new Set([
  "cup", "cups", "tbsp", "tbsps", "tablespoon", "tablespoons", "tsp", "tsps",
  "teaspoon", "teaspoons", "oz", "ounce", "ounces", "lb", "lbs", "pound", "pounds",
  "g", "gram", "grams", "kg", "ml", "l", "liter", "liters", "litre", "litres",
  "clove", "cloves", "can", "cans", "pinch", "pinches", "dash", "slice", "slices",
  "package", "packages", "pkg", "pkgs", "jar", "jars", "stick", "sticks",
  "handful", "bunch", "bunches", "sprig", "sprigs", "piece", "pieces",
]);

// Descriptors that don't change which ingredient is meant.
const FILLER_WORDS = new Set([
  "fresh", "freshly", "chopped", "diced", "minced", "sliced", "shredded", "grated",
  "ground", "crushed", "large", "small", "medium", "ripe", "raw", "cooked",
  "boneless", "skinless", "organic", "whole", "finely", "roughly", "thinly",
  "baby", "extra", "virgin", "peeled", "seeded", "halved", "quartered", "drained",
  "rinsed", "softened", "melted", "beaten", "packed", "of", "and", "or", "a", "an",
  "the", "into", "for", "plus", "more", "as", "needed", "to", "taste", "optional",
]);

// Tokens too generic to anchor a match on their own. Two ingredients that share
// only a weak token (e.g. "garlic powder" and "chili powder") are not a match,
// but an exact normalized equality still is (so "salt" still matches "salt").
const WEAK_TOKENS = new Set([
  "powder", "oil", "sauce", "paste", "extract", "stock", "broth", "mix",
  "seasoning", "flake", "juice", "syrup", "vinegar", "flour", "sugar", "salt",
  "pepper", "water", "spray", "dressing", "spice",
]);

// Plurals whose singular is not just the word minus an ending.
const IRREGULAR_SINGULARS: Record<string, string> = {
  leaves: "leaf",
  loaves: "loaf",
  halves: "half",
  calves: "calf",
  knives: "knife",
};
const IRREGULAR_PLURALS = new Map(
  Object.entries(IRREGULAR_SINGULARS).map(([plural, singular]) => [singular, plural])
);

function singularize(word: string): string {
  if (word.length <= 3) return word;
  if (IRREGULAR_SINGULARS[word]) return IRREGULAR_SINGULARS[word];
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(sses|xes|zes|ches|shes|oes)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function tokenizeIngredientName(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ") // drop parentheticals like "(boneless)"
    .normalize("NFKC")
    .replace(/[^\p{L}\p{M}\s]/gu, " ") // keep letters/diacritics across languages
    .split(/\s+/)
    .filter((word) => word.length > 1 && !UNIT_WORDS.has(word) && !FILLER_WORDS.has(word))
    .map(singularize);
}

/**
 * Reduce a raw ingredient or item name to a comparable phrase: lowercased,
 * parentheticals and non-letters dropped, units/fillers removed, each remaining
 * word singularized. "2 cups fresh Spinach, chopped" -> "spinach".
 */
export function normalizeIngredientName(raw: string): string {
  return tokenizeIngredientName(raw).join(" ");
}

/**
 * Substrings to look for in stored ingredient text when shortlisting recipes
 * in SQL. Singularizing can change a word's ending ("strawberries" ->
 * "strawberry"), so those tokens also search for the plural they came from.
 */
export function ingredientSearchTerms(rawNames: string[]): string[] {
  const terms = new Set<string>();
  for (const rawName of rawNames) {
    for (const token of tokenizeIngredientName(rawName)) {
      terms.add(token);
      if (token.endsWith("y")) terms.add(`${token.slice(0, -1)}ies`);
      const irregularPlural = IRREGULAR_PLURALS.get(token);
      if (irregularPlural) terms.add(irregularPlural);
    }
  }

  return [...terms];
}

function ingredientsMatch(aTokens: string[], bTokens: string[]): boolean {
  if (aTokens.length === 0 || bTokens.length === 0) return false;

  // Exact normalized equality matches even on a weak token ("salt" == "salt").
  if (aTokens.join(" ") === bTokens.join(" ")) return true;

  // Otherwise require a shared token that isn't too generic to anchor on.
  const bSet = new Set(bTokens);
  return aTokens.some((token) => !WEAK_TOKENS.has(token) && bSet.has(token));
}

/** A test for whether an ingredient name is covered by any of the expiring items. */
function createExpiringMatcher(expiringItemNames: string[]): (ingredientName: string) => boolean {
  const expiringTokenSets = expiringItemNames
    .map(tokenizeIngredientName)
    .filter((tokens) => tokens.length > 0);

  return (ingredientName) => {
    const tokens = tokenizeIngredientName(ingredientName);
    return expiringTokenSets.some((expiring) => ingredientsMatch(tokens, expiring));
  };
}

/**
 * Count how many of a recipe's ingredients are covered by the user's expiring
 * items. Returns the count plus the original recipe ingredient names that
 * matched (for the amber-dot highlighting in the UI).
 */
export function countExpiringMatches(
  recipeIngredientNames: string[],
  expiringItemNames: string[]
): { matchCount: number; matchingIngredients: string[] } {
  const matchingIngredients = recipeIngredientNames.filter(createExpiringMatcher(expiringItemNames));
  return { matchCount: matchingIngredients.length, matchingIngredients };
}

export interface IngredientHit {
  recipeId: number;
  recipeName: string;
  ingredientName: string;
}

/**
 * Order recipes by how many of their ingredients the expiring items cover,
 * then by name. `hits` are the ingredient rows a coarse search shortlisted;
 * recipes without a real match are dropped.
 */
export function rankRecipeMatches(hits: IngredientHit[], expiringItemNames: string[]): number[] {
  const isExpiring = createExpiringMatcher(expiringItemNames);
  const matches = new Map<number, { id: number; name: string; count: number }>();

  for (const hit of hits) {
    if (!isExpiring(hit.ingredientName)) continue;
    const match = matches.get(hit.recipeId) ?? { id: hit.recipeId, name: hit.recipeName, count: 0 };
    match.count += 1;
    matches.set(hit.recipeId, match);
  }

  return [...matches.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "en") || a.id - b.id)
    .map((match) => match.id);
}
