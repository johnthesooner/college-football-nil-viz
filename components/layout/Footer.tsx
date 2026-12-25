import Link from "next/link";
import { Database } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm text-muted sm:px-6">
        <div className="flex items-center gap-2 text-text-secondary">
          <Database className="h-4 w-4 text-accent" aria-hidden />
          <span className="font-medium">What is real here</span>
        </div>
        <p className="max-w-3xl leading-relaxed">
          <Link href="/" className="text-accent underline-offset-2 hover:underline">
            SEC Finances
          </Link>{" "}
          uses real figures from schools’ financial reports. The{" "}
          <Link href="/demo" className="text-accent underline-offset-2 hover:underline">
            Demo
          </Link>{" "}
          uses sample data: its players are fictional and its NIL amounts are placeholders.{" "}
          <Link href="/methodology" className="text-accent underline-offset-2 hover:underline">
            Methodology
          </Link>{" "}
          explains the confidence labels and how to load real data.
        </p>
      </div>
    </footer>
  );
}
