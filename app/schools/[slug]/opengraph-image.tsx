import { ImageResponse } from "next/og";
import { getEarlierJumps } from "@/lib/data/costLines";
import { getRise } from "@/lib/data/finances";
import { formatChange, formatDollars, ordinal } from "@/lib/explore/compute";
import { FIRST_SEASON, LATEST_SEASON } from "@/lib/explore/data";
import { getHighlights, getSchoolProfile, SCHOOL_SLUGS } from "@/lib/schools/school";
import { SITE } from "@/lib/site";

export const alt = "A school's athlete-pay line, cost jump and team budgets";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const generateStaticParams = () => SCHOOL_SLUGS.map((slug) => ({ slug }));

/** The picture people see when a school's link is shared. */
export default async function SchoolImage({ params }: { params: Promise<{ slug: string }> }) {
  const profile = getSchoolProfile((await params).slug);
  if (!profile) return new Response("Not found", { status: 404 });
  const { school, finance, total, growth, teams } = profile;
  const rise = finance ? getRise(finance) : null;
  const { highest } = getHighlights(teams);
  const facts = [
    ...(finance
      ? [
          {
            value: finance.athlete_pay_line === 0 ? "$0" : formatDollars(finance.athlete_pay_line),
            label: "on the athlete-pay line, fiscal 2025",
          },
          {
            value: rise === null ? "No jump" : `+${formatDollars(rise)}`,
            label: `${rise === null ? "in general costs" : `in ${finance.general_line?.toLowerCase()}`}, 2025. Earlier jumps: ${getEarlierJumps(school).join(", ") || "none"}`,
          },
        ]
      : []),
    { value: formatDollars(total.value), label: `in team budgets, ${ordinal(total.rank)} of ${total.of} (${LATEST_SEASON})` },
    ...(finance ? [] : [{ value: formatChange(growth.value), label: `budget growth since ${FIRST_SEASON}` }]),
    { value: `${highest.ratio.toFixed(1)}x`, label: `the SEC median: ${highest.label.toLowerCase()}` },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0f1e",
          color: "#f9fafb",
          padding: 64,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", fontSize: 28, color: "#f5a623" }}>{SITE.name}</div>
          <div style={{ display: "flex", fontSize: 84 }}>{school}</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", rowGap: 36 }}>
          {facts.map((f) => (
            <div key={f.label} style={{ display: "flex", flexDirection: "column", width: "50%", gap: 4 }}>
              <div style={{ display: "flex", fontSize: 58 }}>{f.value}</div>
              <div style={{ display: "flex", fontSize: 25, color: "#d1d5db" }}>{f.label}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", fontSize: 22, color: "#9ca3af" }}>
          {`${finance ? "From NCAA and federal reports" : "From federal reports"}. By ${SITE.author}.`}
        </div>
      </div>
    ),
    size,
  );
}
