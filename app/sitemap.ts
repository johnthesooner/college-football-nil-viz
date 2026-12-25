import type { MetadataRoute } from "next";
import { SCHOOL_SLUGS } from "@/lib/schools/school";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/schools", ...SCHOOL_SLUGS.map((s) => `/schools/${s}`), "/explore", "/trends", "/forecast", "/results", "/built", "/oklahoma"].map((path) => ({ url: new URL(path, siteUrl()).href }));
}
