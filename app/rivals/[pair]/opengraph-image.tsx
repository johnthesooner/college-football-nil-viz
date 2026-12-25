import { ImageResponse } from "next/og";
import { HIGHLIGHT } from "@/components/charts/palette";
import { LATEST_SEASON } from "@/lib/explore/data";
import { FAMOUS, getDuel, pairSlug } from "@/lib/rivals/rivals";
import { heavy, Paper, SHARE_SIZE } from "@/lib/shareImage";
import { SITE } from "@/lib/site";

export const alt = "Two schools compared: sports where each reports more spending";
export const size = SHARE_SIZE;
export const contentType = "image/png";
/** The well-known matchups are made at build time. The rest are made when first asked for. */
export const generateStaticParams = () => FAMOUS.map(([a, b]) => ({ pair: pairSlug(a, b) }));

export default async function RivalsImage({ params }: { params: Promise<{ pair: string }> }) {
  const duel = getDuel((await params).pair);
  if (!duel) return new Response("Not found", { status: 404 });
  const sides = [
    { school: duel.a.school, won: duel.leads.a, color: HIGHLIGHT[0] },
    { school: duel.b.school, won: duel.leads.b, color: HIGHLIGHT[1] },
  ];
  return new ImageResponse(
    (
      <Paper width={1200} height={630}>
        <div style={{ position: "absolute", left: 64, top: 48, fontSize: 28 }}>
          {`${SITE.name}: sports where each reports more spending, ${LATEST_SEASON}`}
        </div>
        {sides.map((s, i) => (
          <div key={s.school} style={{ position: "absolute", left: 64 + i * 580, top: 104, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: s.school.length > 13 ? 48 : 60, height: 76, ...heavy(2) }}>
              <div style={{ width: 30, height: 30, borderRadius: 6, background: s.color }} />
              {s.school}
            </div>
            <div style={{ display: "flex", fontSize: 330, lineHeight: 1.1, ...heavy(14) }}>{String(s.won)}</div>
          </div>
        ))}
        <div style={{ position: "absolute", left: 594, top: 92, width: 3, height: 448, background: "#b23a2e" }} />
        <div style={{ position: "absolute", left: 602, top: 92, width: 3, height: 448, background: "#b23a2e" }} />
        <div style={{ position: "absolute", left: 64, top: 546, fontSize: 26 }}>
          {`${duel.sports.length} shared sports. From federal reports. By ${SITE.author}.`}
        </div>
      </Paper>
    ),
    size,
  );
}
