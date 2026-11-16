import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FoodPageData } from "@/lib/foods";
import { getFoodImage } from "@/lib/food-images";
import { cn } from "@/lib/utils";

interface FoodGuideCardProps {
  food: FoodPageData;
  /** Small label above the food's name. */
  eyebrow: string;
  showIntro?: boolean;
  className?: string;
}

export function FoodGuideCard({ food, eyebrow, showIntro = false, className }: FoodGuideCardProps) {
  return (
    <Link
      href={`/foods/${food.slug}`}
      className={cn(
        "group block h-full overflow-hidden rounded-3xl bg-warm-white shadow-warm-sm ring-1 ring-warm-100 transition-shadow duration-300 hover:shadow-warm-lg",
        className
      )}
    >
      <div className="relative h-40 w-full overflow-hidden bg-warm-50 sm:h-44">
        <Image
          src={getFoodImage(food.imageKey)}
          alt={food.imageAlt}
          fill
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>
      <div className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-stone-500">{eyebrow}</p>
          <h3 className="mt-1 text-lg font-bold tracking-tight text-stone-900 group-hover:text-sage-700">
            {food.displayName}
          </h3>
          {showIntro && <p className="mt-2 line-clamp-2 text-sm text-stone-600">{food.intro}</p>}
        </div>
        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-stone-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-sage-700" />
      </div>
    </Link>
  );
}
