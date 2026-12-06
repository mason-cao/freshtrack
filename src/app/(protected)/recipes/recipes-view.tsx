"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { RecipeCard } from "@/components/recipes/recipe-card";
import { RecipeDetail } from "@/components/recipes/recipe-detail";
import { RecipeDiveBar } from "@/components/recipes/recipe-dive-bar";
import { BookOpen, Compass, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { useRecipeCatalog } from "@/hooks/use-recipe-catalog";
import { ErrorState, InlineError, LoadingState } from "@/components/ui/async-state";

import type { Recipe, RecipeCatalogData } from "@/lib/recipes";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 300, damping: 30 },
  },
};

export function RecipesView({ initialCatalog }: { initialCatalog?: RecipeCatalogData }) {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [searchResetKey, setSearchResetKey] = useState(0);
  const {
    suggestions, diveRecipes, cuisineOptions, categoryOptions, query, updateQuery, clearFilters,
    loading, loadingMore, searching, error, hasLoaded, loadMoreFailed, diveTotal, hasActiveFilters, canShowMore,
    retry, showMore,
  } = useRecipeCatalog(initialCatalog);
  const hydrated = useHydrated();

  function handleClearFilters() {
    clearFilters();
    setSearchResetKey((key) => key + 1);
  }

  // Server data waits for the browser so the page draws the same way either way.
  if (!hydrated || loading) {
    return <LoadingState label="Loading recipes" />;
  }

  // Only a first load with nothing to show takes over the page; later failures
  // are reported inline so the results already on screen stay.
  if (error && !hasLoaded) {
    return (
      <ErrorState
        message={error}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <h1 className="text-2xl xl:text-3xl font-bold text-stone-900">Recipes</h1>
        <p className="text-sm xl:text-base text-stone-500 mt-0.5">
          Find recipes to use up expiring ingredients
        </p>
      </motion.div>

      {suggestions.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <div className="rounded-lg bg-amber-50 p-1.5">
              <Sparkles className="h-4 w-4 text-amber-500" />
            </div>
            <h2 className="text-base font-semibold text-stone-900">Use It Up</h2>
            <span className="text-sm text-stone-400">
              Recipes using your expiring items
            </span>
          </div>
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 xl:gap-5"
          >
            {suggestions.map((recipe) => (
              <motion.div key={recipe.id} variants={item}>
                <RecipeCard recipe={recipe} onSelect={setSelectedRecipe} isUseItUp />
              </motion.div>
            ))}
          </motion.div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center gap-2">
          <div className="rounded-lg bg-sage-50 p-1.5">
            <Compass className="h-4 w-4 text-sage-600" />
          </div>
          <h2 className="text-base font-semibold text-stone-900">Explore Recipes</h2>
          <span className="text-sm text-stone-400">Search and filter the full catalog</span>
        </div>

        <div className="mb-4">
          <RecipeDiveBar
            search={query.search}
            onSearchChange={(value) => updateQuery({ search: value })}
            searchResetKey={searchResetKey}
            cuisine={query.cuisine}
            onCuisineChange={(value) => updateQuery({ cuisine: value })}
            cuisineOptions={cuisineOptions}
            category={query.category}
            onCategoryChange={(value) => updateQuery({ category: value })}
            categoryOptions={categoryOptions}
            sort={query.sort}
            onSortChange={(value) => updateQuery({ sort: value })}
            resultCount={diveRecipes.length}
            resultTotal={diveTotal}
          />
        </div>

        {error && !loadMoreFailed && (
          <div className="mb-4">
            <InlineError title="Couldn't update the recipes." message={error} onRetry={retry} />
          </div>
        )}

        {diveRecipes.length > 0 ? (
          <div className="space-y-5" aria-busy={searching}>
            <motion.div
              key={`${query.search}|${query.cuisine}|${query.category}|${query.sort}`}
              variants={container}
              initial="hidden"
              animate="show"
              className={`grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 xl:gap-5 transition-opacity duration-200 ${
                searching ? "pointer-events-none opacity-50" : ""
              }`}
            >
              {diveRecipes.map((recipe) => (
                <motion.div key={recipe.id} variants={item}>
                  <RecipeCard recipe={recipe} onSelect={setSelectedRecipe} />
                </motion.div>
              ))}
            </motion.div>

            {loadMoreFailed && error && (
              <InlineError title="Couldn't load more recipes." message={error} onRetry={retry} />
            )}

            {/* canShowMore turns false as soon as the next page is requested, so keep
                the button up while it loads to show its "Loading..." state. */}
            {(canShowMore || loadingMore) && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={showMore}
                  disabled={loadingMore || searching}
                  className="rounded-full border border-sage-200 bg-warm-white px-4 py-2 text-sm font-medium text-sage-700 shadow-warm-sm transition-colors duration-200 hover:bg-sage-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loadingMore ? "Loading..." : "Show more"}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-warm-200 bg-warm-white/70">
            <EmptyState
              icon={BookOpen}
              title={hasActiveFilters ? "No recipes match your filters" : "No recipes yet"}
              description={
                hasActiveFilters
                  ? "Try a different search or clear a filter to see more."
                  : "Recipes have not been added for this environment yet."
              }
              actionLabel={hasActiveFilters ? "Clear filters" : undefined}
              onAction={hasActiveFilters ? handleClearFilters : undefined}
            />
          </div>
        )}
      </section>

      <RecipeDetail
        recipe={selectedRecipe}
        open={!!selectedRecipe}
        onClose={() => setSelectedRecipe(null)}
      />
    </div>
  );
}
