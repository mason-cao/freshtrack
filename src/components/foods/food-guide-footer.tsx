import type { FoodPageData } from "@/lib/foods";
import { GuideCta } from "./guide-cta";

export function FoodGuideFooter({ food }: { food: FoodPageData }) {
  return (
    <>
      <GuideCta eyebrow="A kitchen ledger" title={`Stop wasting ${food.displayName.toLowerCase()}.`}>
        FreshTrack is a free pantry tracker that surfaces items before they expire, ranks recipes
        by what you already have, and tracks money saved over time. Built for busy households,
        not factory inventory.
      </GuideCta>

      {food.sources.length > 0 && (
        <section className="bg-warm-white">
          <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
            <p className="eyebrow text-stone-500">Sources</p>
            <ul className="mt-3 space-y-1.5 text-sm text-stone-500">
              {food.sources.map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 transition-colors hover:text-stone-900"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
