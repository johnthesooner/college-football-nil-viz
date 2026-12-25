import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

/** A labeled link to an outside source. */
export function SourceLink({ url, name, className }: { url: string; name: string; className?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex min-h-6 items-center gap-1 text-xs font-medium text-info underline-offset-2 hover:underline",
        className,
      )}
    >
      {name}
      <ExternalLink className="h-3 w-3" aria-hidden />
    </a>
  );
}
