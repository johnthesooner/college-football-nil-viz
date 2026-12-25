import { ExternalLink } from "lucide-react";
import { cn, isExampleUrl } from "@/lib/utils";

interface SourceLinkProps {
  url: string | null;
  name: string | null;
  className?: string;
}

/**
 * Renders a labeled external source link. With nothing real to open, it shows
 * plain text instead: the source's name, a sample row's example label, or "No
 * source" — we never imply a source we don't have.
 */
export function SourceLink({ url, name, className }: SourceLinkProps) {
  if (!url || isExampleUrl(url)) {
    return <span className={cn("text-xs text-muted", className)}>{name || "No source"}</span>;
  }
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
      {name ?? "Source"}
      <ExternalLink className="h-3 w-3" aria-hidden />
    </a>
  );
}
