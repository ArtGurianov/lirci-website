import type { Metadata } from "next";
import type { AppLocale } from "@/i18n/routing";

export const SITE_URL = "https://lirci.artgurianov.com";
export const GITHUB_OWNER = "ArtGurianov";
export const GITHUB_REPO = "lirci";
export const GITHUB_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`;
export const HOMEBREW_TAP = "artgurianov/tap";
export const LIRCI_VERSION = "0.8.0";
export const SITE_UPDATED_AT = new Date("2026-12-24T00:00:00Z");
export const LICENSE_NAME = "Apache-2.0";

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export const HOMEBREW_INSTALL_SNIPPET = [
  "brew tap artgurianov/tap",
  "brew trust --formula artgurianov/tap/lirci",
  "brew install artgurianov/tap/lirci",
].join("\n");

export function canonicalUrl(locale: AppLocale, path = "") {
  const clean = path.startsWith("/") ? path : path ? `/${path}` : "";
  return `${SITE_URL}/${locale}${clean}`;
}

export function buildAlternates(
  locale: AppLocale,
  path = ""
): Metadata["alternates"] {
  const clean = path.startsWith("/") ? path : path ? `/${path}` : "";
  return {
    canonical: `${SITE_URL}/${locale}${clean}`,
    languages: {
      en: `${SITE_URL}/en${clean}`,
      ru: `${SITE_URL}/ru${clean}`,
      "x-default": `${SITE_URL}/en${clean}`,
    },
  };
}

export function buildPageMetadata({
  locale,
  path = "",
  title,
  description,
  type = "website",
}: {
  locale: AppLocale;
  path?: string;
  title: string;
  description: string;
  type?: "website" | "article";
}): Metadata {
  const url = canonicalUrl(locale, path);
  return {
    title,
    description,
    alternates: buildAlternates(locale, path),
    openGraph: {
      type,
      siteName: "LIRCI",
      locale: locale === "ru" ? "ru_RU" : "en_US",
      url,
      title,
      description,
      images: [
        {
          url: `${SITE_URL}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: "LIRCI — Local Batch CI on Apple Silicon",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/opengraph-image`],
    },
  };
}
