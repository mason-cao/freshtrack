import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Leaf } from "lucide-react";
import { foodCategoryLabels, foods, type FoodCategory, type FoodPageData } from "@/lib/foods";
import { FoodGuideCard } from "@/components/foods/food-guide-card";
import { GuideCta } from "@/components/foods/guide-cta";
import { LandingNav } from "@/components/landing/landing-nav";
import { LandingFooter } from "@/components/landing/landing-footer";
import { Reveal } from "@/components/landing/reveal";
import { siteUrl } from "@/lib/site-url";

const categoryOrder: FoodCategory[] = [
  "produce",
  "dairy",
  "meat",
  "seafood",
  "bakery",
  "grains",
];

const categoryBlurbs: Record<FoodCategory, string> = {
  produce: "Fresh produce wilts the fastest. The right paper towel, the right drawer, and the right neighbors can double shelf life.",
  dairy: "Dairy is more durable than the sell-by date suggests, but only if the temperature stays cold and stable.",
  meat: "Raw poultry has the shortest fridge window of common proteins. The food safety rules are mostly about timing and handling.",
  seafood: "Fresh fish has a tight window. Time and temperature matter more than appearance, and the freezer is the right answer when you cannot cook it promptly.",
  bakery: "Bread storage is counterintuitive. The fridge actually accelerates staling, and visible mold means the whole loaf goes.",
  grains: "Cooked grains carry food safety considerations most people miss. Cool fast, refrigerate fast, reheat hot.",
};

function groupByCategory(items: FoodPageData[]) {
  const groups = new Map<FoodCategory, FoodPageData[]>();
  for (const food of items) {
    const existing = groups.get(food.category) ?? [];
    existing.push(food);
    groups.set(food.category, existing);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.displayName.localeCompare(b.displayName));
  }
  return groups;
}

const foodsIndexTitle = "Food shelf life and storage guides";
const foodsIndexSocialTitle = `${foodsIndexTitle} · FreshTrack`;
const foodsIndexDescription =
  "How long common foods last, how to store them, and how to tell when they have gone bad. Free guides for busy households, sourced from USDA FoodKeeper.";

export const metadata: Metadata = {
  // The root layout's title template appends "· FreshTrack".
  title: foodsIndexTitle,
  description: foodsIndexDescription,
  alternates: { canonical: "/foods" },
  openGraph: {
    type: "website",
    title: foodsIndexSocialTitle,
    description: foodsIndexDescription,
    url: `${siteUrl}/foods`,
  },
  twitter: {
    card: "summary_large_image",
    title: foodsIndexSocialTitle,
    description: foodsIndexDescription,
  },
};

export default function FoodsIndexPage() {
  const groups = groupByCategory(foods);
  const activeCategories = categoryOrder.filter((cat) => groups.has(cat));

  return (
    <>
      <LandingNav />

      <main id="main-content">
        <section className="relative isolate overflow-hidden bg-cream pt-24 sm:pt-28 lg:pt-32">
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              background:
                "radial-gradient(70% 50% at 80% 20%, rgba(82, 122, 82, 0.10) 0%, rgba(82, 122, 82, 0) 60%)",
            }}
            aria-hidden
          />

          <div className="relative mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-16 lg:px-8">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-stone-500">
                <li>
                  <Link href="/" className="transition-colors hover:text-stone-900">
                    Home
                  </Link>
                </li>
                <ChevronRight className="h-3 w-3 text-stone-400" aria-hidden />
                <li className="text-stone-900" aria-current="page">
                  Foods
                </li>
              </ol>
            </nav>

            <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
              <div className="max-w-3xl">
                <p className="eyebrow text-sage-700">
                  <Leaf className="mr-1.5 inline-block h-3.5 w-3.5" />
                  Shelf life and storage guides
                </p>
                <h1 className="mt-3 text-3xl font-bold leading-[1.1] tracking-tight text-stone-900 sm:text-4xl lg:text-5xl">
                  How long does food last? Honest answers, by item.
                </h1>
                <p className="mt-5 text-base leading-relaxed text-stone-600 sm:text-lg">
                  Concrete shelf life numbers, storage tips that actually work,
                  and how to tell when an item has crossed the line. Sourced
                  from USDA FoodKeeper, USDA FSIS, and academic postharvest
                  research.
                </p>
              </div>

              <dl className="grid grid-cols-3 gap-3 lg:max-w-sm">
                <div className="rounded-2xl bg-warm-white p-4 ring-1 ring-warm-100">
                  <dt className="eyebrow text-stone-500">Guides</dt>
                  <dd className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
                    {foods.length}
                  </dd>
                </div>
                <div className="rounded-2xl bg-warm-white p-4 ring-1 ring-warm-100">
                  <dt className="eyebrow text-stone-500">Categories</dt>
                  <dd className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
                    {activeCategories.length}
                  </dd>
                </div>
                <div className="rounded-2xl bg-warm-white p-4 ring-1 ring-warm-100">
                  <dt className="eyebrow text-stone-500">Cost</dt>
                  <dd className="mt-1 text-2xl font-bold tracking-tight text-sage-700">
                    Free
                  </dd>
                </div>
              </dl>
            </div>

            <nav
              aria-label="Jump to category"
              className="mt-10 flex flex-wrap gap-2"
            >
              {activeCategories.map((cat) => (
                <a
                  key={cat}
                  href={`#${cat}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-warm-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 ring-1 ring-warm-100 transition-all duration-200 hover:translate-y-[-1px] hover:bg-sage-50 hover:text-sage-700 hover:ring-sage-100"
                >
                  {foodCategoryLabels[cat]}
                  <span className="text-stone-400">{groups.get(cat)?.length}</span>
                </a>
              ))}
            </nav>
          </div>
        </section>

        <div className="bg-warm-white">
          {activeCategories.map((cat, sectionIndex) => {
            const items = groups.get(cat) ?? [];
            return (
              <section
                key={cat}
                id={cat}
                className={`scroll-mt-24 ${
                  sectionIndex % 2 === 0 ? "bg-warm-white" : "bg-cream"
                }`}
              >
                <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
                  <Reveal>
                    <div className="flex items-end justify-between gap-6">
                      <div className="max-w-2xl">
                        <p className="eyebrow text-sage-700">
                          {String(sectionIndex + 1).padStart(2, "0")} ·{" "}
                          {foodCategoryLabels[cat]}
                        </p>
                        <h2 className="mt-3 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl lg:text-4xl">
                          {foodCategoryLabels[cat]}.
                        </h2>
                        <p className="mt-3 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
                          {categoryBlurbs[cat]}
                        </p>
                      </div>
                      <p className="hidden text-sm text-stone-500 sm:block">
                        {items.length} {items.length === 1 ? "guide" : "guides"}
                      </p>
                    </div>
                  </Reveal>

                  <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((food, i) => (
                      <Reveal key={food.slug} delay={0.04 * i}>
                        <FoodGuideCard
                          food={food}
                          eyebrow={foodCategoryLabels[food.category]}
                          showIntro
                        />
                      </Reveal>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <GuideCta eyebrow="The whole pitch" title="Track these foods in your actual kitchen.">
          FreshTrack surfaces items before they expire, suggests recipes that use what is about
          to go off, and tracks money saved over time. Free to use.
        </GuideCta>
      </main>

      <LandingFooter />
    </>
  );
}
