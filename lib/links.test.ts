import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sitemap from "@/app/sitemap";
import { PAIR_SLUGS } from "@/lib/rivals/rivals";
import { SCHOOL_SLUGS } from "@/lib/schools/school";
import nextConfig from "@/next.config";

const ROOT = join(__dirname, "..");

/** Every .ts and .tsx file under a folder, as a path from the repo root. */
const sources = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => join(dir, f));

const SCHOOL_PAGES = SCHOOL_SLUGS.map((s) => `/schools/${s}`);
const PAIR_PAGES = PAIR_SLUGS.map((s) => `/rivals/${s}`);
const isPage = (path: string): boolean =>
  [...SCHOOL_PAGES, ...PAIR_PAGES].includes(path) || existsSync(join(ROOT, "app", path, "page.tsx"));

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
    expect(moves.map((m) => m.source)).toEqual(["/finances", "/methodology"]);
    for (const m of moves) {
      expect(isPage(m.destination), m.destination).toBe(true);
      expect(isPage(m.source), m.source).toBe(false);
    }
  });
});

describe("pages", () => {
  it("ships the front page visible, not behind a loading skeleton", () => {
    expect(existsSync(join(ROOT, "app/loading.tsx"))).toBe(false);
  });

  it("lists every page in the sitemap", () => {
    const pages = sources("app")
      .filter((f) => f.endsWith("page.tsx"))
      .map((f) => f.replace(/^app/, "").replace(/\/?page\.tsx$/, "") || "/")
      .flatMap((path) => (path === "/schools/[slug]" ? SCHOOL_PAGES : path === "/rivals/[pair]" ? PAIR_PAGES : [path]));
    expect(sitemap().map((p) => new URL(p.url).pathname).sort()).toEqual(pages.sort());
  });

  it("points only at repository files that exist", () => {
    const paths = [...sources("app"), ...sources("components")].flatMap((file) =>
      [...readFileSync(join(ROOT, file), "utf8").matchAll(/\/blob\/main\/([\w./-]+)/g)].map((m) => m[1]),
    );
    expect(paths).toHaveLength(3);
    for (const path of paths) expect(existsSync(join(ROOT, path)), path).toBe(true);
  });
});
