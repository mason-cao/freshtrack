"use client";

import { motion } from "framer-motion";
import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FreshnessStatus } from "@/lib/freshness";
import { SearchInput } from "@/components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type PantryFilter = "all" | FreshnessStatus;
export type PantrySort = "expiry" | "name" | "added" | "category";

const filters: { value: PantryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "urgent", label: "Urgent" },
  { value: "warning", label: "Expiring" },
  { value: "fresh", label: "Fresh" },
  { value: "expired", label: "Expired" },
];

const sortOptions: { value: PantrySort; label: string }[] = [
  { value: "expiry", label: "Expiry Date" },
  { value: "name", label: "Name" },
  { value: "added", label: "Date Added" },
  { value: "category", label: "Category" },
];

interface SearchFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  /** Change it to drop search text that is still being typed, as "Clear filters" does. */
  searchResetKey: number;
  filter: PantryFilter;
  onFilterChange: (value: PantryFilter) => void;
  sort: PantrySort;
  onSortChange: (value: PantrySort) => void;
  /** Items shown after the search and filter are applied. */
  itemCount: number;
  /** Items in each freshness state, before any filtering. */
  statusCounts: Record<FreshnessStatus, number>;
}

export function SearchFilterBar({
  search,
  onSearchChange,
  searchResetKey,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  itemCount,
  statusCounts,
}: SearchFilterBarProps) {
  const totalCount = Object.values(statusCounts).reduce((total, count) => total + count, 0);

  return (
    <div className="space-y-3">
      <SearchInput
        key={searchResetKey}
        value={search}
        onChange={onSearchChange}
        placeholder="Search items..."
        label="Search pantry items"
        countLabel={`${itemCount} ${itemCount === 1 ? "item" : "items"}`}
      />

      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <div className="flex gap-1.5 shrink-0">
          {filters.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => onFilterChange(f.value)}
              aria-pressed={filter === f.value}
              className={cn(
                "relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap",
                filter === f.value
                  ? "text-white"
                  : "text-stone-600 hover:bg-warm-50"
              )}
            >
              {filter === f.value && (
                <motion.div
                  layoutId="filter-chip"
                  className="absolute inset-0 rounded-full bg-sage-500"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {f.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                    filter === f.value ? "bg-white/20 text-white" : "bg-warm-50 text-stone-400"
                  )}
                >
                  {f.value === "all" ? totalCount : statusCounts[f.value]}
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="ml-auto shrink-0 flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-stone-400" />
          <Select value={sort} onValueChange={(value) => onSortChange(value as PantrySort)}>
            <SelectTrigger aria-label="Sort pantry items" className="h-8 w-[130px] border-0 bg-transparent text-xs shadow-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
