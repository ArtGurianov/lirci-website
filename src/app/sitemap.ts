import type { MetadataRoute } from "next";
import { routing, type AppLocale } from "@/i18n/routing";
import { DOC_PAGES } from "@/data/docs";
import { getAllComparisonMetas } from "@/lib/compare-articles";
import { getAllGuideMetas } from "@/lib/guides";
import { SITE_UPDATED_AT, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/compare",
    "/guides",
    "/changelog",
    "/docs",
    ...DOC_PAGES.map((page) => `/docs/${page.slug}`),
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const route of staticRoutes) {
    for (const locale of routing.locales) {
      entries.push({
        url: `${SITE_URL}/${locale}${route}`,
        lastModified: SITE_UPDATED_AT,
        changeFrequency: route === "" ? "weekly" : "monthly",
        priority:
          route === ""
            ? 1.0
            : route === "/compare" || route === "/guides"
              ? 0.9
              : 0.8,
        alternates: {
          languages: {
            en: `${SITE_URL}/en${route}`,
            ru: `${SITE_URL}/ru${route}`,
          },
        },
      });
    }
  }

  for (const locale of routing.locales) {
    const typedLocale = locale as AppLocale;
    for (const meta of getAllComparisonMetas(typedLocale)) {
      const route = `/compare/${meta.slug}`;
      const lastModified = new Date(`${meta.updatedAt}T00:00:00Z`);
      entries.push({
        url: `${SITE_URL}/${locale}${route}`,
        lastModified: Number.isNaN(lastModified.getTime())
          ? SITE_UPDATED_AT
          : lastModified,
        changeFrequency: "monthly",
        priority: 0.9,
        alternates: {
          languages: {
            en: `${SITE_URL}/en${route}`,
            ru: `${SITE_URL}/ru${route}`,
          },
        },
      });
    }

    for (const meta of getAllGuideMetas(typedLocale)) {
      const route = `/guides/${meta.slug}`;
      const lastModified = new Date(`${meta.updatedAt}T00:00:00Z`);
      entries.push({
        url: `${SITE_URL}/${locale}${route}`,
        lastModified: Number.isNaN(lastModified.getTime())
          ? SITE_UPDATED_AT
          : lastModified,
        changeFrequency: "monthly",
        priority: 0.9,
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
