import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sitemap from "@/app/sitemap";
import { SCHOOL_SLUGS } from "@/lib/schools/school";
import nextConfig from "@/next.config";

const ROOT = join(__dirname, "..");

/** Every .ts and .tsx file under a folder, as a path from the repo root. */
const sources = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => join(dir, f));

const SCHOOL_PAGES = SCHOOL_SLUGS.map((s) => `/schools/${s}`);
const isPage = (path: string): boolean =>
  SCHOOL_PAGES.includes(path) || existsSync(join(ROOT, "app", path, "page.tsx"));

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
    expect(moves.map((m) => m.source)).toEqual(["/finances", "/methodology", "/timeline", "/flow", "/nil", "/players"]);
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

  it("keeps the demo out of the menu, the sitemap and search results", () => {
    const read = (file: string) => readFileSync(join(ROOT, file), "utf8");
    expect(read("components/layout/Nav.tsx")).not.toContain("/demo");
    expect(sitemap().some((p) => p.url.includes("/demo"))).toBe(false);
    expect(read("app/demo/layout.tsx")).toContain("robots: { index: false }");
  });

  it("lists every real page in the sitemap", () => {
    const real = pages
      .filter((f) => !f.startsWith(join("app", "demo")))
      .map((f) => f.replace(/^app/, "").replace(/\/?page\.tsx$/, "") || "/")
      .flatMap((path) => (path === "/schools/[slug]" ? SCHOOL_PAGES : [path]));
    expect(sitemap().map((p) => new URL(p.url).pathname).sort()).toEqual(real.sort());
  });

  it("shows sample data only under /demo, where the layout labels it", () => {
    expect(pages.filter(usesSample).filter((f) => !f.startsWith(join("app", "demo")))).toEqual([]);
    expect(readFileSync(join(ROOT, "app/demo/layout.tsx"), "utf8")).toContain("<DemoBar />");
  });
});
