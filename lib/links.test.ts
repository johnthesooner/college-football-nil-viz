import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import nextConfig from "@/next.config";

const ROOT = join(__dirname, "..");

/** Every .ts and .tsx file under a folder, as a path from the repo root. */
const sources = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => join(dir, f));

const isPage = (path: string): boolean => existsSync(join(ROOT, "app", path, "page.tsx"));

/** Internal addresses in a file, from href="/x" and href: "/x", without the #part. */
const internalLinks = (file: string): string[] =>
  [...readFileSync(join(ROOT, file), "utf8").matchAll(/href(?:=|: )"(\/[^"#]*)/g)].map((m) => m[1]);

describe("addresses", () => {
  it("has no link to a page that doesn't exist", () => {
    const links = [...sources("app"), ...sources("components")].flatMap((file) =>
      internalLinks(file).map((path) => ({ file, path })),
    );
    expect(links.length).toBeGreaterThan(10);
    expect(links.filter((l) => !isPage(l.path))).toEqual([]);
  });

  it("sends every old address to a page, and keeps no page at the old one", async () => {
    const moves = await nextConfig.redirects!();
    expect(moves.map((m) => m.source)).toEqual(["/finances", "/timeline", "/flow", "/nil", "/players"]);
    for (const m of moves) {
      expect(isPage(m.destination), m.destination).toBe(true);
      expect(isPage(m.source), m.source).toBe(false);
    }
  });
});

describe("the front page and the demo", () => {
  const usesSample = (file: string): boolean =>
    /from "@\/lib\/data\/(players|nil|seasons|schools)"/.test(readFileSync(join(ROOT, file), "utf8"));
  const pages = sources("app").filter((f) => f.endsWith("page.tsx"));

  it("ships the front page visible, not behind a loading skeleton", () => {
    expect(existsSync(join(ROOT, "app/loading.tsx"))).toBe(false);
  });

  it("opens on real data only", () => {
    expect(usesSample("app/page.tsx")).toBe(false);
  });

  it("shows sample data only under /demo, where the layout labels it", () => {
    // Methodology is the one exception: it counts the sample's rows to describe them.
    expect(pages.filter(usesSample).filter((f) => !f.startsWith(join("app", "demo")))).toEqual([
      join("app", "methodology", "page.tsx"),
    ]);
    expect(readFileSync(join(ROOT, "app/demo/layout.tsx"), "utf8")).toContain("<DemoBar />");
  });
});
