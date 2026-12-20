import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { DOC_PAGES } from "@/data/docs";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes = [
    "",
    "/compare",
    "/changelog",
    "/docs",
    ...DOC_PAGES.map((page) => `/docs/${page.slug}`),
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const route of routes) {
    for (const locale of routing.locales) {
      entries.push({
        url: `${SITE_URL}/${locale}${route}`,
        lastModified: now,
        changeFrequency: route === "" ? "weekly" : "monthly",
        priority: route === "" ? 1.0 : route === "/compare" ? 0.9 : 0.8,
        alternates: {
          languages: {
            en: `${SITE_URL}/en${route}`,
            ru: `${SITE_URL}/ru${route}`,
          },
        },
      });
    }
  }

  return entries;
}
