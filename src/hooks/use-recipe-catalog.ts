"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchJson } from "@/lib/api-client";
import { subscribeToPantryUpdates } from "@/lib/pantry-events";
import { uniqueRecipeRows } from "@/lib/recipe-results";
import { DEFAULT_RECIPE_FILTERS, MAX_RECIPE_QUERY_OFFSET, recipeQueryParams } from "@/lib/recipe-query";
import type {
  Recipe, RecipeCatalogData, RecipeFilters, RecipeFacets, RecipeResultsResponse,
} from "@/lib/recipes";
import { useResource } from "./use-resource";

const loadSuggestions = (signal: AbortSignal) => fetchJson<Recipe[]>("/api/recipes/suggestions", { signal });
const loadFacets = (signal: AbortSignal) => fetchJson<RecipeFacets>("/api/recipes/facets", { signal });

/** `initial` is what the server already loaded for the opening query, if anything. */
export function useRecipeCatalog(initial?: RecipeCatalogData) {
  // The server's results stand in for the opening request; any change of
  // query, offset, or a refresh fetches as usual.
  const [seeded] = useState(() => initial !== undefined);
  const [diveRecipes, setDiveRecipes] = useState<Recipe[]>(() => initial?.results.recipes ?? []);
  const [loading, setLoading] = useState(!initial);
  // Once any page has loaded, later failures leave the results on screen.
  const [hasLoaded, setHasLoaded] = useState(initial !== undefined);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [diveOffset, setDiveOffset] = useState(0);
  const [diveTotal, setDiveTotal] = useState(initial?.results.total ?? 0);
  const [nextOffset, setNextOffset] = useState(
    initial ? initial.results.offset + initial.results.recipes.length : 0
  );

  const [query, setQuery] = useState<RecipeFilters>(DEFAULT_RECIPE_FILTERS);

  const updateQuery = useCallback((patch: Partial<RecipeFilters>) => {
    setQuery((current) => ({ ...current, ...patch }));
    setDiveOffset(0);
  }, []);

  const clearFilters = useCallback(() => {
    setQuery((current) => ({
      search: "",
      cuisine: null,
      category: null,
        sort: current.sort,
    }));
    setDiveOffset(0);
  }, []);

  const { data: suggestions = [] } = useResource(loadSuggestions, {
    subscribe: subscribeToPantryUpdates,
    initialData: initial?.suggestions,
  });
  const { data: facets } = useResource(loadFacets, { initialData: initial?.facets });
  const refresh = useCallback(() => {
    setDiveOffset(0);
    setRefreshKey((key) => key + 1);
  }, []);
  // Repeat the request that failed, at the same offset, keeping what is shown.
  const retry = useCallback(() => setRefreshKey((key) => key + 1), []);
  useEffect(() => subscribeToPantryUpdates(refresh), [refresh]);

  useEffect(() => {
    if (seeded && query === DEFAULT_RECIPE_FILTERS && diveOffset === 0 && refreshKey === 0) return;
    const params = recipeQueryParams(query, diveOffset);

    setError(null);
    setLoadingMore(diveOffset > 0);
    setSearching(diveOffset === 0);

    const controller = new AbortController();

    fetchJson<RecipeResultsResponse>(`/api/recipes?${params.toString()}`, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setDiveRecipes((current) => data.offset === 0 ? data.recipes : uniqueRecipeRows(current, data.recipes));
        setDiveTotal(data.total);
        setNextOffset(data.offset + data.recipes.length);
        setHasLoaded(true);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Unable to load recipes.");
        setLoading(false);
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        setLoadingMore(false);
        setSearching(false);
      });

    return () => {
      controller.abort();
    };
  }, [seeded, query, refreshKey, diveOffset]);

  const hasActiveFilters =
    query.search !== "" ||
    query.cuisine !== null ||
    query.category !== null;
  const canShowMore = nextOffset > diveOffset && nextOffset < diveTotal && nextOffset <= MAX_RECIPE_QUERY_OFFSET;
  // Any change of query or a refresh resets the offset, so a failure at a
  // non-zero offset is always a "Show more" request.
  const loadMoreFailed = error !== null && diveOffset > 0;

  return {
    suggestions, diveRecipes, cuisineOptions: facets?.cuisines ?? [], categoryOptions: facets?.categories ?? [],
    query, updateQuery, clearFilters, loading, loadingMore, searching, error, hasLoaded, loadMoreFailed, diveTotal,
    hasActiveFilters, canShowMore, refresh, retry,
    showMore: () => { if (canShowMore && !searching && !loadingMore) setDiveOffset(nextOffset); },
  };
}
