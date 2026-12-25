import { ImageResponse } from "next/og";
import { getDocumentedMoney } from "@/lib/data/finances";
import { formatMillions } from "@/lib/utils";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name}: ${SITE.finding}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The picture people see when a link to the site is shared. Its numbers come from the data. */
export default function ShareImage() {
  const kinds = { invoices: "invoices", preliminary_total: "preliminary total", cost_rise: "rise in one cost line" };

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0a0f1e",
          color: "#f9fafb",
          padding: 64,
          gap: 56,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 520, justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 30, color: "#f5a623" }}>{SITE.name}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", fontSize: 52, lineHeight: 1.12 }}>
              {SITE.finding}
            </div>
            <div style={{ display: "flex", fontSize: 27, lineHeight: 1.4, color: "#d1d5db" }}>
              All three show $0 on the athlete-pay line of their NCAA reports.
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#9ca3af" }}>{SITE.author}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 18 }}>
          {getDocumentedMoney().map((m) => (
            <div key={m.school} style={{ display: "flex", flexDirection: "column", gap: 2, marginBottom: 14 }}>
              <div style={{ display: "flex", fontSize: 26, color: "#d1d5db" }}>{m.school}</div>
              <div style={{ display: "flex", fontSize: 60, color: "#f5a623" }}>
                {`${m.kind === "cost_rise" ? "+" : ""}${formatMillions(m.amount)}`}
              </div>
              <div style={{ display: "flex", fontSize: 24, color: "#9ca3af" }}>{`${kinds[m.kind]}, fiscal 2025`}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
