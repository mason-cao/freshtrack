"use client";

import { SlidersHorizontal } from "lucide-react";
import { SearchInput } from "@/components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SORT_OPTIONS: { value: "relevance" | "name"; label: string }[] = [
  { value: "relevance", label: "Best match" },
  { value: "name", label: "A–Z" },
];

// Radix Select has no null value, so a sentinel stands in for "no filter".
const ALL = "__all__";

interface RecipeDiveBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  /** Change it to drop search text that is still being typed, as "Clear filters" does. */
  searchResetKey: number;
  cuisine: string | null;
  onCuisineChange: (value: string | null) => void;
  cuisineOptions: string[];
  category: string | null;
  onCategoryChange: (value: string | null) => void;
  categoryOptions: string[];
  sort: "relevance" | "name";
  onSortChange: (value: "relevance" | "name") => void;
  resultCount: number;
  resultTotal: number;
}

export function RecipeDiveBar({
  search,
  onSearchChange,
  searchResetKey,
  cuisine,
  onCuisineChange,
  cuisineOptions,
  category,
  onCategoryChange,
  categoryOptions,
  sort,
  onSortChange,
  resultCount,
  resultTotal,
}: RecipeDiveBarProps) {
  const resultLabel =
    resultTotal > resultCount
      ? `${resultCount}/${resultTotal} recipes`
      : `${resultCount} ${resultCount === 1 ? "recipe" : "recipes"}`;

  return (
    <div className="space-y-3">
      <SearchInput
        key={searchResetKey}
        value={search}
        onChange={onSearchChange}
        placeholder="Search recipes..."
        label="Search recipes"
        countLabel={resultLabel}
      />

      <div className="flex flex-wrap items-center gap-2">
        {cuisineOptions.length > 0 && (
          <Select
            value={cuisine ?? ALL}
            onValueChange={(value) => onCuisineChange(value === ALL ? null : value)}
          >
            <SelectTrigger aria-label="Filter by cuisine" className="h-8 w-[150px] text-xs">
              <SelectValue placeholder="All cuisines" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All cuisines</SelectItem>
              {cuisineOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {categoryOptions.length > 0 && (
          <Select
            value={category ?? ALL}
            onValueChange={(value) => onCategoryChange(value === ALL ? null : value)}
          >
            <SelectTrigger aria-label="Filter by category" className="h-8 w-[150px] text-xs">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {categoryOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-stone-400" />
          <Select value={sort} onValueChange={(value) => onSortChange(value as "relevance" | "name")}>
            <SelectTrigger aria-label="Sort recipes" className="h-8 w-[130px] border-0 bg-transparent text-xs shadow-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
