import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Clock, Calendar } from "lucide-react";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAllGuideMetas } from "@/lib/guides";
import { buildPageMetadata, serializeJsonLd, SITE_URL } from "@/lib/site";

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
    path: "/guides",
    title: t("guidesTitle"),
    description: t("guidesDescription"),
  });
}

export default async function GuidesIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const typedLocale = locale as AppLocale;
  const isRu = typedLocale === "ru";
  const guides = getAllGuideMetas(typedLocale);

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
        name: isRu ? "Практические гайды" : "Guides",
        item: `${SITE_URL}/${typedLocale}/guides`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-3xl">
          <Badge variant="default">
            {isRu ? "ПРАКТИЧЕСКИЕ ГАЙДЫ" : "ENGINEERING GUIDES"}
          </Badge>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-5xl">
            {isRu
              ? "Пошаговые разборы реальных сценариев LIRCI"
              : "Practical local CI workflows on Apple Silicon"}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {isRu
              ? "Воспроизводимые сценарии для PostgreSQL-шардов, локального запуска GitHub Actions без push, диагностики Rosetta после ребута VM, подключения AI-агентов по MCP и разбора attest preflight."
              : "Reproducible walkthroughs for resuming PostgreSQL shards, running GitHub Actions locally without pushing, fixing Rosetta binfmt after VM reboots, connecting coding agents via MCP, and diagnosing preflight reuse."}
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {guides.map((guide) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}`}
              className="group flex flex-col justify-between rounded-lg border border-border bg-card p-6 transition-colors hover:border-signal-amber/40"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-signal-amber">
                    {guide.category}
                  </span>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3" />
                      {guide.updatedAt}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      {guide.readingTime}
                    </span>
                  </div>
                </div>
                <h2 className="mt-3 font-display text-xl font-semibold tracking-[-0.02em] text-foreground transition-colors group-hover:text-signal-amber">
                  {guide.headline}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {guide.summary}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-signal-amber">
                {isRu ? "Открыть гайд" : "Read guide"}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap items-center gap-3 border-t border-border pt-8">
          <Button asChild size="lg">
            <Link href="/docs/getting-started">
              {isRu ? "Документация Quickstart" : "Open Getting Started Docs"}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/compare">
              {isRu ? "Сравнение с конкурентами" : "Compare CI Tools"}
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}
