"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { clamp, cn } from "@/lib/utils";

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Pixels between the tooltip and its trigger, and between it and the screen edge. */
const GAP = 8;

/**
 * Minimal hover/focus tooltip for inline explanations (chart-independent;
 * Recharts supplies its own tooltips). It is placed on the screen, not inside
 * its parent, so a scrolling table can't cut it off: above the trigger if it
 * fits there, otherwise below.
 */
export function Tooltip({ content, children, className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const trigger = triggerRef.current?.getBoundingClientRect();
      const tip = tipRef.current;
      if (!trigger || !tip) return;
      const centered = trigger.left + trigger.width / 2 - tip.offsetWidth / 2;
      const rightmost = document.documentElement.clientWidth - tip.offsetWidth - GAP;
      const above = trigger.top - tip.offsetHeight - GAP;
      tip.style.left = `${clamp(centered, GAP, rightmost)}px`;
      tip.style.top = `${above >= GAP ? above : trigger.bottom + GAP}px`;
    };
    place();
    window.addEventListener("scroll", place, true); // true: also hears the table's own scrolling
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  return (
    <span
      ref={triggerRef}
      className={cn("inline-flex", className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      tabIndex={0}
    >
      {children}
      {open && (
        <span
          ref={tipRef}
          role="tooltip"
          className="fixed z-40 w-max max-w-xs rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-xs leading-snug text-text-secondary shadow-lg"
        >
          {content}
        </span>
      )}
    </span>
  );
}
