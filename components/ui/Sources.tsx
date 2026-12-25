import type { SourceRef } from "@/lib/types";
import { SourceLink } from "@/components/ui/SourceLink";

/** A list of source links, stacked or in a row. */
export function Sources({ items, inline = false }: { items: SourceRef[]; inline?: boolean }) {
  return (
    <span className={inline ? "flex flex-wrap gap-x-4 gap-y-1" : "flex flex-col gap-1"}>
      {items.map((s) => (
        <SourceLink key={s.url} url={s.url} name={s.name} />
      ))}
    </span>
  );
}
