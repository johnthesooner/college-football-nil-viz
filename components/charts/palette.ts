// Hex values mirroring the @theme tokens in globals.css. Recharts renders SVG
// with computed attributes, so we pass concrete hex here rather than relying on
// CSS-variable resolution inside the chart library.
export const CHART = {
  accent: "#f5a623",
  accentDim: "#b37a1a",
  success: "#10b981",
  info: "#38bdf8",
  warning: "#f59e0b",
  danger: "#ef4444",
  muted: "#9ca3af",
  neutral: "#6b7280", // gray bars and lines; not a token, and too dark for text
  grid: "#1f2937",
  border: "#374151",
  surface: "#111827",
  surface2: "#1f2937",
  textPrimary: "#f9fafb",
  textSecondary: "#d1d5db",
} as const;

/**
 * Up to three highlighted series against gray ones. Every pair stays apart for
 * color-blind readers on the dark card background (checked with a palette validator).
 */
export const HIGHLIGHT = ["#338ced", "#e76624", "#00a888"] as const;

/** Series shown only as context. */
export const CONTEXT = "#4b5563";
