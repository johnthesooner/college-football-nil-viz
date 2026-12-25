"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenText, Menu, X } from "lucide-react";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Finding" },
  { href: "/schools", label: "Schools" },
  { href: "/explore", label: "Explore" },
  { href: "/trends", label: "Trends" },
  { href: "/forecast", label: "Forecast" },
  { href: "/results", label: "Budget vs. results" },
  { href: "/built", label: "How it was built" },
];

/** Links in a row on wide screens, behind a Menu button on narrow ones. */
export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-7xl flex-wrap items-center gap-1 px-4 py-3 sm:px-6"
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        <Link href="/" onClick={() => setOpen(false)} className="mr-4 flex shrink-0 items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent/15 text-accent">
            <BookOpenText className="h-4 w-4" aria-hidden />
          </span>
          <span className="text-sm font-semibold tracking-tight text-text-primary">{SITE.name}</span>
        </Link>

        <button
          type="button"
          aria-expanded={open}
          aria-controls="main-links"
          onClick={() => setOpen(!open)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text-primary lg:hidden"
        >
          {open ? <X className="h-4 w-4" aria-hidden /> : <Menu className="h-4 w-4" aria-hidden />}
          Menu
        </button>

        <ul
          id="main-links"
          className={cn(
            "w-full flex-col gap-0.5 pt-2 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:pt-0",
            open ? "flex" : "hidden",
          )}
        >
          {LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors lg:py-1.5",
                    active
                      ? "bg-surface-2 text-accent"
                      : "text-text-secondary hover:bg-surface-2 hover:text-text-primary",
                  )}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
