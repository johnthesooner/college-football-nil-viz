import { ImageResponse } from "next/og";
import { HIGHLIGHT } from "@/components/charts/palette";
import { BUDGET_SEASON, getCount } from "@/lib/playoff/playoff";
import { heavy, Paper, SHARE_SIZE } from "@/lib/shareImage";
import { SITE } from "@/lib/site";

export const alt = "Playoff wins so far for the bigger and the smaller football budget";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default function PlayoffImage() {
  const { bigger, smaller } = getCount();
  const sides = [
    { label: "Bigger budget", won: bigger, color: HIGHLIGHT[0] },
    { label: "Smaller budget", won: smaller, color: HIGHLIGHT[1] },
  ];
  return new ImageResponse(
    (
      <Paper width={1200} height={630}>
        <div style={{ position: "absolute", left: 64, top: 48, fontSize: 28 }}>
          {`${SITE.name}: College Football Playoff wins so far`}
        </div>
        {sides.map((s, i) => (
          <div key={s.label} style={{ position: "absolute", left: 64 + i * 580, top: 104, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 56, height: 76, ...heavy(2) }}>
              <div style={{ width: 30, height: 30, borderRadius: 6, background: s.color }} />
              {s.label}
            </div>
            <div style={{ display: "flex", fontSize: 330, lineHeight: 1.1, ...heavy(14) }}>{String(s.won)}</div>
          </div>
        ))}
        <div style={{ position: "absolute", left: 594, top: 92, width: 3, height: 448, background: "#b23a2e" }} />
        <div style={{ position: "absolute", left: 602, top: 92, width: 3, height: 448, background: "#b23a2e" }} />
        <div style={{ position: "absolute", left: 64, top: 546, fontSize: 26 }}>
          {`Reported football spending, ${BUDGET_SEASON}. Not NIL money. By ${SITE.author}.`}
        </div>
      </Paper>
    ),
    size,
  );
}
