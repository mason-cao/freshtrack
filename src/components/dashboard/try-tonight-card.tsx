"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChefHat, Clock } from "lucide-react";
import { getRecipeHeroImage } from "@/lib/food-images";
import { totalTimeMinutes } from "@/lib/recipe-query";
import type { Recipe } from "@/lib/recipes";

/** The best recipe for what is expiring, linking through to the recipes page. */
export function TryTonightCard({ recipe }: { recipe: Recipe }) {
  // Imported catalog recipes carry no times; hide the clock rather than show "0 min".
  const minutes = totalTimeMinutes(recipe);
  const matchingIngredients = recipe.matchingIngredients ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30, delay: 0.4 }}
      className="xl:col-span-5 xl:row-span-2"
    >
      <Link href="/recipes" className="block group cursor-pointer h-full">
        <div className="h-full overflow-hidden rounded-2xl border border-warm-100 bg-warm-white shadow-warm transition-all duration-200 group-hover:translate-y-[-1px] group-hover:shadow-warm-lg">
          <div className="hidden xl:block relative h-52 2xl:h-60 overflow-hidden bg-warm-50">
            <Image
              src={recipe.imageUrl || getRecipeHeroImage(recipe.name)}
              alt=""
              fill
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
              sizes="(min-width: 1280px) 38vw, 33vw"
              quality={90}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/35 via-stone-900/0 to-transparent" />
            <div className="absolute top-3 left-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-warm-white/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-sage-700 shadow-warm-sm">
                <ChefHat className="h-3 w-3" /> Try tonight
              </span>
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-sage-50 p-2 shrink-0 xl:hidden">
                <ChefHat className="h-5 w-5 text-sage-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-sage-600 mb-1 xl:hidden">
                  Try Tonight
                </p>
                <p className="font-semibold text-stone-900 xl:text-lg">{recipe.name}</p>
                <p className="text-sm text-stone-500 mt-1 line-clamp-1 xl:line-clamp-3">
                  {recipe.description}
                </p>
                {matchingIngredients.length > 0 && (
                  <div className="hidden xl:flex flex-wrap gap-1.5 mt-3">
                    {matchingIngredients.slice(0, 4).map((ingredient) => (
                      <span
                        key={ingredient}
                        className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700"
                      >
                        {ingredient}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-3 mt-3 text-xs text-stone-400">
                  {minutes ? (
                    <>
                      <Clock className="h-3 w-3" />
                      <span>{minutes} min</span>
                    </>
                  ) : null}
                  <ArrowRight className="h-3 w-3 ml-auto group-hover:text-sage-600 transition-colors" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
