"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/filters/Select";
import { CopyButton } from "@/components/ui/CopyButton";
import { SCHOOLS } from "@/lib/explore/data";
import { schoolSlug } from "@/lib/explore/view";

/** Switch to another school, or copy this one's link. */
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
    </div>
  );
}
