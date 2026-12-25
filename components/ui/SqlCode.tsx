const KEYWORDS =
  "with|as|select|distinct|from|where|and|or|not|in|on|is|null|inner|left|cross|join|group|by|order|having|union|all|over|partition|case|when|then|else|end|desc|true|false";
const FUNCTIONS =
  "sum|avg|count|min|max|rank|median|lag|corr|var_pop|sqrt|round|cast|coalesce|nullif|greatest|abs|left|right|lower|replace";
const TOKENS = new RegExp(
  `(--[^\\n]*|\\{#[\\s\\S]*?#\\})|('(?:[^']|'')*')|(\\{\\{[\\s\\S]*?\\}\\}|\\{%[\\s\\S]*?%\\})|\\b(${FUNCTIONS})(?=\\()|\\b(${KEYWORDS})\\b`,
  "gi",
);
/** In the order of the groups above: comment, text, dbt template, function, keyword. */
const STYLES = ["text-muted", "text-success", "text-accent", "text-info", "text-info font-medium"];

/** SQL with light coloring. Wide lines scroll inside the box. */
export function SqlCode({ children, label }: { children: string; label: string }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const match of children.matchAll(TOKENS)) {
    if (match.index > at) parts.push(children.slice(at, match.index));
    const group = match.slice(1).findIndex((m) => m !== undefined);
    parts.push(
      <span key={match.index} className={STYLES[group]}>
        {match[0]}
      </span>,
    );
    at = match.index + match[0].length;
  }
  parts.push(children.slice(at));
  return (
    <pre
      tabIndex={0}
      role="region"
      aria-label={label}
      className="max-h-[28rem] overflow-auto rounded-lg border border-border bg-background p-4 text-xs leading-relaxed text-text-secondary"
    >
      <code>{parts}</code>
    </pre>
  );
}
