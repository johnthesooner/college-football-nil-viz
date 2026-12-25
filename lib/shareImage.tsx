// Pieces shared by the pictures shown when a link is posted. Satori draws these, so styles are inline.
export const SHARE_SIZE = { width: 1200, height: 630 };
export const INK = "#15261b";
export const PAPER = "#e4eedb";

/** Ruled ledger paper, 45px to a line. */
export function Paper({ width, height, children }: { width: number; height: number; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", position: "relative", width, height, background: PAPER, color: INK, overflow: "hidden" }}>
      {Array.from({ length: Math.floor(height / 45) }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: 0, top: (i + 1) * 45, width, height: 2, background: "#a9c69a" }} />
      ))}
      {children}
    </div>
  );
}

/** The bundled font has one weight, so an outline thickens large figures. */
export const heavy = (width: number, color: string = INK) => ({ WebkitTextStroke: `${width}px ${color}` });
