"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

const COMMIT_DELAY_MS = 300;

interface SearchInputProps {
  value: string;
  /** Receives the text once typing pauses, or at once when the field is cleared. */
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  /** Result count shown at the right edge of the field. */
  countLabel: string;
}

export function SearchInput({ value, onChange, placeholder, label, countLabel }: SearchInputProps) {
  const [text, setText] = useState(value);

  // Follow changes made elsewhere, such as a "Clear filters" button.
  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => onChange(text), COMMIT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
      <input
        type="text"
        placeholder={placeholder}
        aria-label={label}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="w-full rounded-xl border-0 bg-warm-white py-2.5 pl-10 pr-24 text-sm text-stone-900 shadow-warm-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-sage-500/40"
      />
      <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
        {text && (
          <button
            type="button"
            onClick={() => {
              setText("");
              onChange("");
            }}
            className="cursor-pointer rounded-full p-1 text-stone-400 transition-colors duration-200 hover:bg-warm-50 hover:text-stone-700"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <span aria-live="polite" className="whitespace-nowrap text-xs text-stone-400">
          {countLabel}
        </span>
      </div>
    </div>
  );
}
