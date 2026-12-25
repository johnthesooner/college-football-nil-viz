import { ImageResponse } from "next/og";
import { getDocumentedMoney } from "@/lib/data/finances";
import { heavy, Paper, SHARE_SIZE } from "@/lib/shareImage";
import { SITE } from "@/lib/site";
import { joinWords } from "@/lib/utils";

export const alt = `${SITE.name}: ${SITE.headline}`;
export const size = SHARE_SIZE;
export const contentType = "image/png";

/** The picture people see when a link to the site is shared. */
export default function ShareImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0a0f1e", color: "#f9fafb" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 610, padding: "56px 48px 56px 64px" }}>
          <div style={{ display: "flex", fontSize: 30, color: "#f5a623" }}>{SITE.name}</div>
          <div style={{ display: "flex", fontSize: 62, lineHeight: 1.08, ...heavy(2, "#f9fafb") }}>
            {/* A hyphen that never breaks, so "athlete-pay" stays on one line. */}
            {SITE.headline.replace("-", "\u2011")}
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#d1d5db" }}>Can you spot the NIL money?</div>
        </div>
        <Paper width={590} height={630}>
          <div style={{ position: "absolute", left: 40, top: 48, fontSize: 28 }}>Report to the NCAA, fiscal 2025</div>
          <div style={{ position: "absolute", left: 40, top: 93, fontSize: 28 }}>Athlete-pay line</div>
          <div style={{ position: "absolute", right: 48, top: 120, fontSize: 350, lineHeight: 1.1, ...heavy(14) }}>$0</div>
          <div style={{ position: "absolute", left: 40, top: 543, fontSize: 25 }}>
            {joinWords(getDocumentedMoney().map((m) => m.school))}
          </div>
        </Paper>
      </div>
    ),
    size,
  );
}
