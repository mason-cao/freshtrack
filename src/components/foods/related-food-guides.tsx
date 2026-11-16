import { foodCategoryLabels, getRelatedFoods, type FoodPageData } from "@/lib/foods";
import { Reveal } from "@/components/landing/reveal";
import { FoodGuideCard } from "./food-guide-card";

export function RelatedFoodGuides({ food }: { food: FoodPageData }) {
  const relatedFoods = getRelatedFoods(food.slug);
  if (relatedFoods.length === 0) return null;

  return (
    <section id="related" className="relative bg-cream">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="eyebrow text-sage-700">Related foods</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl lg:text-4xl">
              Foods that go bad on the same shelf.
            </h2>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {relatedFoods.map((related, i) => (
            <Reveal key={related.slug} delay={0.06 * i}>
              <FoodGuideCard food={related} eyebrow={foodCategoryLabels[related.category]} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
