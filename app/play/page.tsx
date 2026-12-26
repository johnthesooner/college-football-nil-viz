import type { Metadata } from "next";
import Link from "next/link";
import { SpotIt } from "@/components/story/SpotIt";
import { getDocumentedMoney } from "@/lib/data/finances";
import { getRounds } from "@/lib/story/rounds";

export const metadata: Metadata = {
  title: "Can you spot the NIL money?",
  description: "Three real schools, three cost charts. One has NIL money on its books, by its own account or its documents. Three rounds.",
  alternates: { canonical: "/play" },
};

/** The front page's game on its own, so a shared score opens straight on it. */
export default function PlayPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-balance font-display text-4xl font-bold leading-none text-text-primary sm:text-6xl">
        Can you spot the NIL money?
      </h1>
      <p className="mb-8 mt-4 max-w-3xl text-base leading-relaxed text-text-secondary sm:text-lg">
        NIL money is what college athletes earn from their name, image and likeness. Each round shows how three real
        schools&apos; costs moved. At one of them, documents or the school itself tie NIL money to its books. Pick from
        the charts alone.
      </p>
      <h2 className="sr-only">The game</h2>
      <SpotIt rounds={getRounds()} money={getDocumentedMoney()} />
      <p className="mt-12 border-t-2 border-border pt-6 text-base text-text-secondary">
        <Link href="/" className="font-semibold text-accent underline-offset-4 hover:underline">
          Read the whole story
        </Link>{" "}
        behind the three schools.
      </p>
    </div>
  );
}
