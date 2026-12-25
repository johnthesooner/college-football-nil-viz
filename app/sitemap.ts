import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/explore", "/results", "/built", "/oklahoma"].map((path) => ({ url: new URL(path, siteUrl()).href }));
}
