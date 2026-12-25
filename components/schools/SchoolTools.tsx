"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Select } from "@/components/filters/Select";
import { CopyButton } from "@/components/ui/CopyButton";
import { SCHOOLS } from "@/lib/explore/data";
import { schoolSlug } from "@/lib/explore/view";
import { suggestRival } from "@/lib/rivals/rivals";

/** Switch to another school, copy this one's link, or put it against a rival. */
export function SchoolTools({ slug }: { slug: string }) {
  const router = useRouter();
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <Select
        ariaLabel="Switch school"
        value={slug}
        onChange={(next) => router.push(`/schools/${next}`)}
        options={SCHOOLS.map((s) => ({ value: schoolSlug(s), label: s }))}
        className="w-48"
      />
      <CopyButton label="Copy link" getText={() => window.location.href} />
      <Link href={`/rivals/${suggestRival(slug)}`} className="text-sm font-medium text-accent underline-offset-2 hover:underline">
        Compare with a rival
      </Link>
    </div>
  );
}
