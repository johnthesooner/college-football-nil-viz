import { ImageResponse } from "next/og";
import { HIGHLIGHT } from "@/components/charts/palette";
import { heavy, Paper, SHARE_SIZE } from "@/lib/shareImage";
import { SITE } from "@/lib/site";
import { getRounds } from "@/lib/story/rounds";

export const alt = "Three unnamed schools' cost charts. Which one has documented NIL money?";
export const size = SHARE_SIZE;
export const contentType = "image/png";

const W = 316;
const H = 250;

/** The first round's three charts, unnamed, as someone starting the game sees them. */
export default function PlayImage() {
  const round = getRounds()[0];
  const max = Math.max(...round.flatMap((e) => [...e.facilities, ...e.other]));
  const points = (line: number[]) =>
    line.map((v, i) => `${10 + (i / (line.length - 1)) * (W - 20)},${H - 10 - (v / max) * (H - 24)}`).join(" ");
  return new ImageResponse(
    (
      <Paper width={1200} height={630}>
        <div style={{ position: "absolute", left: 64, top: 50, fontSize: 28 }}>{SITE.name}</div>
        <div style={{ position: "absolute", left: 64, top: 92, fontSize: 66, ...heavy(2) }}>Which has documented NIL money?</div>
        {round.map((e, i) => (
          <div key={i} style={{ position: "absolute", left: 64 + i * 378, top: 200, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 40, height: 54, ...heavy(2) }}>{`School ${"ABC"[i]}`}</div>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
              <rect x="1" y="1" width={W - 2} height={H - 2} fill="#0a0f1e" rx="8" />
              <polyline points={points(e.facilities)} fill="none" stroke={HIGHLIGHT[0]} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
              <polyline points={points(e.other)} fill="none" stroke={HIGHLIGHT[1]} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          </div>
        ))}
        <div style={{ position: "absolute", left: 64, top: 546, fontSize: 26 }}>
          Three real schools, 2019 to 2025. Pick from the charts alone.
        </div>
      </Paper>
    ),
    size,
  );
}
