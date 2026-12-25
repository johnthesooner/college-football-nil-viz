"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/filters/Select";
import { CopyButton } from "@/components/ui/CopyButton";
import { SCHOOLS } from "@/lib/explore/data";
import { pairSlug } from "@/lib/rivals/rivals";

/** Pick either side of the matchup. Each pairing has its own address, so a pick opens a page. */
export function RivalPicker({ a, b }: { a: string; b: string }) {
  const router = useRouter();
  const open = (x: string, y: string) => router.push(`/rivals/${pairSlug(x, y)}`, { scroll: false });
  const options = (other: string) => SCHOOLS.filter((s) => s !== other).map((s) => ({ value: s, label: s }));
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select ariaLabel="First school" value={a} onChange={(s) => open(s, b)} options={options(b)} className="w-44" />
      <span className="text-sm text-muted">against</span>
      <Select ariaLabel="Second school" value={b} onChange={(s) => open(a, s)} options={options(a)} className="w-44" />
      <CopyButton label="Copy link" getText={() => `${window.location.origin}/rivals/${pairSlug(a, b)}`} />
    </div>
  );
}
