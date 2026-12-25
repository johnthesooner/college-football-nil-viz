import { ImageResponse } from "next/og";
import { getFinanceSummary, getSchoolFinances, getRise } from "@/lib/data/finances";
import { formatMillions } from "@/lib/utils";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name}: 1 of 15 public SEC schools used the athlete-pay line in fiscal 2025`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The picture people see when a link to the site is shared. Its numbers come from the data. */
export default function ShareImage() {
  const summary = getFinanceSummary();
  const jumps = getSchoolFinances().flatMap((s) => {
    const rise = getRise(s);
    return rise === null ? [] : [{ school: s.school, rise }];
  });
  const largest = Math.max(...jumps.map((j) => j.rise));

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
            <div style={{ display: "flex", fontSize: 58, lineHeight: 1.1 }}>
              Athlete pay rarely shows in college finance reports
            </div>
            <div style={{ display: "flex", fontSize: 27, lineHeight: 1.4, color: "#d1d5db" }}>
              {`${summary.on_pay_line.length} of ${summary.schools} public Southeastern Conference schools used the athlete-pay line. A general cost line jumped at ${summary.jumped}.`}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#9ca3af" }}>{SITE.author}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#9ca3af", marginBottom: 8 }}>
            Rise in one cost line, fiscal 2025
          </div>
          {jumps.map((j) => (
            <div key={j.school} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#d1d5db" }}>
                <span>{j.school}</span>
                <span>{`+${formatMillions(j.rise)}`}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  height: 12,
                  width: `${(j.rise / largest) * 100}%`,
                  background: "#338ced",
                  borderRadius: 3,
                }}
              />
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
