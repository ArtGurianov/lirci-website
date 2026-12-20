import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ExternalLink, ArrowRight } from "lucide-react";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { CHANGELOG_RELEASES } from "@/data/changelog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  buildPageMetadata,
  GITHUB_URL,
  LIRCI_VERSION,
  SITE_URL,
} from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const typedLocale = locale as AppLocale;
  const t = await getTranslations({ locale, namespace: "meta" });

  return buildPageMetadata({
    locale: typedLocale,
    path: "/changelog",
    title: t("changelogTitle"),
    description: t("changelogDescription"),
  });
}

export default async function ChangelogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const typedLocale = locale as AppLocale;
  const isRu = typedLocale === "ru";

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "LIRCI",
        item: `${SITE_URL}/${typedLocale}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: isRu ? "Релизы" : "Changelog",
        item: `${SITE_URL}/${typedLocale}/changelog`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="border-b border-border pb-8">
          <div className="flex items-center gap-2">
            <Badge variant="default">CHANGELOG</Badge>
            <Badge variant="emerald">v{LIRCI_VERSION}</Badge>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-5xl">
            {isRu ? "История релизов LIRCI" : "LIRCI Release History"}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {isRu
              ? "Все ключевые изменения от v0.2.0 до актуального v0.6.0 со ссылками на теги и артефакты GitHub Releases."
              : "Key milestones from v0.2.0 through the current v0.6.0 release, linked directly to GitHub Releases and verified artifacts."}
          </p>
        </div>

        <div className="mt-10 space-y-6">
          {CHANGELOG_RELEASES.map((release, idx) => (
            <section
              key={release.tag}
              className="rounded-lg border border-border bg-card p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-mono text-lg font-semibold text-foreground">
                    {release.tag}
                  </h2>
                  {idx === 0 ? (
                    <Badge variant="emerald">
                      {isRu ? "Актуальный" : "Latest"}
                    </Badge>
                  ) : null}
                </div>
                <a
                  href={`${GITHUB_URL}/releases/tag/${release.tag}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-primary"
                >
                  GitHub Release
                  <ExternalLink className="size-3" />
                </a>
              </div>

              <p className="mt-4 text-sm font-medium text-foreground">
                {release.summary[typedLocale]}
              </p>

              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {release.highlights[typedLocale].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-border pt-8">
          <Button asChild size="lg">
            <Link href="/docs/getting-started">
              {isRu ? "Установить v" + LIRCI_VERSION : "Install v" + LIRCI_VERSION}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <a
              href={`${GITHUB_URL}/releases`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {isRu ? "Все релизы на GitHub" : "All GitHub Releases"}
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
        </div>
      </div>
    </>
  );
}
