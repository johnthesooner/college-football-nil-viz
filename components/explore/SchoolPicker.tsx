"use client";

import { HIGHLIGHT } from "@/components/charts/palette";
import { SCHOOLS } from "@/lib/explore/data";
import { MAX_SCHOOLS } from "@/lib/explore/view";
import { cn } from "@/lib/utils";

interface SchoolPickerProps {
  picked: (string | null)[];
  /** Schools with this team. The others stay in the list, marked. */
  available: Set<string>;
  onToggle: (school: string) => void;
}

/** One chip per school. A picked chip shows the color its line and bar use. */
export function SchoolPicker({ picked, available, onToggle }: SchoolPickerProps) {
  const full = picked.filter(Boolean).length >= MAX_SCHOOLS;
  return (
    <div role="group" aria-label={`Schools to highlight, up to ${MAX_SCHOOLS}`} className="flex flex-wrap gap-1.5">
      {SCHOOLS.map((school) => {
        const slot = picked.indexOf(school);
        const active = slot >= 0;
        const missing = !available.has(school);
        return (
          <button
            key={school}
            type="button"
            aria-pressed={active}
            disabled={!active && (full || missing)}
            onClick={() => onToggle(school)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
              active
                ? "border-text-secondary bg-surface-2 text-text-primary"
                : "border-border bg-surface-2 text-text-secondary enabled:hover:border-muted enabled:hover:text-text-primary disabled:cursor-not-allowed disabled:bg-transparent disabled:text-muted",
            )}
          >
            {active && (
              <span
                aria-hidden
                className="h-2 w-2 rounded-full"
                style={{ background: missing ? "transparent" : HIGHLIGHT[slot] }}
              />
            )}
            {school}
            {missing && <span className="font-normal">(no team)</span>}
          </button>
        );
      })}
    </div>
  );
}
