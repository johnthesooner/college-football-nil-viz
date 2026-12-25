import Link from "next/link";
import { SITE } from "@/lib/site";

const LINK = "font-medium text-accent underline-offset-2 hover:underline";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm leading-relaxed text-muted sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <p className="max-w-xl">
          <span className="font-medium text-text-secondary">{SITE.name}</span> is a project by {SITE.author}. Its
          figures come from schools&apos; own reports and federal data, for noncommercial use with{" "}
          <Link href="/built#credits" className={LINK}>
            credit to the sources
          </Link>
          .
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          <li>
            <a href={SITE.repo} target="_blank" rel="noopener noreferrer" className={LINK}>
              Code
            </a>
          </li>
          <li>
            <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer" className={LINK}>
              LinkedIn
            </a>
          </li>
          <li>
            <Link href="/demo" className="underline-offset-2 hover:underline">
              Early demo (sample data)
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
