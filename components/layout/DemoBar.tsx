"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS: { href: string; label: string }[] = [
  { href: "/demo", label: "Overview" },
  { href: "/demo/timeline", label: "Timeline" },
  { href: "/demo/flow", label: "Flow Map" },
  { href: "/demo/nil", label: "NIL Money" },
  { href: "/demo/players", label: "Players" },
  { href: "/demo/methodology", label: "Labels" },
];

/** Sits on top of every demo page: says the data is a sample, then links the demo pages. */
export function DemoBar() {
  const pathname = usePathname();

  return (
    <div className="border-b border-warning/40 bg-warning/10">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <p role="note" className="flex items-start gap-2 text-sm leading-relaxed text-text-secondary">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
          <span>
            <span className="font-semibold text-warning">Demo on sample data.</span> Players, NIL amounts
            and sources are made up, and totals are illustrative. Nothing here is a finding. Real figures are on the{" "}
            <Link href="/" className="font-medium text-accent underline-offset-2 hover:underline">
              front page
            </Link>
            .
          </span>
        </p>
        <nav aria-label="Demo pages" className="mt-2">
          <ul className="flex flex-wrap gap-0.5">
            {TABS.map((tab) => {
              const active = pathname === tab.href;
              return (
                <li key={tab.href}>
                  <Link
                    href={tab.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-surface-2 text-accent"
                        : "text-text-secondary hover:bg-surface-2 hover:text-text-primary",
                    )}
                  >
                    {tab.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
