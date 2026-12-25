"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenText } from "lucide-react";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Finding" },
  { href: "/schools", label: "Schools" },
  { href: "/explore", label: "Explore" },
  { href: "/results", label: "Budget vs. results" },
  { href: "/built", label: "How it was built" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
      <nav aria-label="Main" className="mx-auto flex max-w-7xl items-center gap-1 px-4 py-3 sm:px-6">
        <Link href="/" className="mr-4 flex items-center gap-2 shrink-0">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent/15 text-accent">
            <BookOpenText className="h-4 w-4" aria-hidden />
          </span>
          <span className="sr-only text-sm font-semibold tracking-tight text-text-primary sm:not-sr-only">
            {SITE.name}
          </span>
        </Link>

        <ul className="flex flex-1 items-center gap-0.5 overflow-x-auto">
          {LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block whitespace-nowrap rounded-md px-2 py-1.5 text-sm font-medium transition-colors sm:px-3",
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
