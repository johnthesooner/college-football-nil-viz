import type { MetadataRoute } from "next";
import { PAIR_SLUGS } from "@/lib/rivals/rivals";
import { SCHOOL_SLUGS } from "@/lib/schools/school";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    "/play",
    "/playoff",
    "/schools",
    ...SCHOOL_SLUGS.map((s) => `/schools/${s}`),
    "/rivals",
    ...PAIR_SLUGS.map((s) => `/rivals/${s}`),
    "/explore",
    "/trends",
    "/forecast",
    "/results",
    "/built",
    "/oklahoma",
  ].map((path) => ({ url: new URL(path, siteUrl()).href }));
}
