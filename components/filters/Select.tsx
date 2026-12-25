"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectOption {
  value: string;
  label: string;
  /** Options that share a group are listed together under its name. */
  group?: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  className?: string;
}

/** Themed native <select> with a custom chevron. */
export function Select({ value, onChange, options, ariaLabel, className }: SelectProps) {
  const groups = [...new Set(options.map((o) => o.group).filter((g): g is string => Boolean(g)))];
  const item = (o: SelectOption) => (
    <option key={o.value} value={o.value} className="bg-surface text-text-primary">
      {o.label}
    </option>
  );
  return (
    <div className={cn("relative", className)}>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-md border border-border bg-surface-2 py-1.5 pl-3 pr-8 text-sm text-text-primary focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
      >
        {options.filter((o) => !o.group).map(item)}
        {groups.map((g) => (
          <optgroup key={g} label={g} className="bg-surface text-muted">
            {options.filter((o) => o.group === g).map(item)}
          </optgroup>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </div>
  );
}
