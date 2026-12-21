import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Scale,
} from "lucide-react";
import { routing, type AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAllComparisonMetas } from "@/lib/compare-articles";
import { GUIDE_RELATED_COMPARISONS } from "@/lib/contextual-links";
import {
  getAllGuideMetas,
  getAllGuideSlugs,
  getGuideArticle,
} from "@/lib/guides";
import {
  buildPageMetadata,
  GITHUB_URL,
  LIRCI_VERSION,
  serializeJsonLd,
  SITE_URL,
} from "@/lib/site";

export function generateStaticParams() {
  const slugs = getAllGuideSlugs();
  return routing.locales.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const typedLocale = locale as AppLocale;
  const guide = await getGuideArticle(typedLocale, slug);
  if (!guide) return {};

  const base = buildPageMetadata({
    locale: typedLocale,
    path: `/guides/${slug}`,
    title: guide.title,
    description: guide.description,
    type: "article",
  });

  return {
    ...base,
    keywords: guide.keywords,
  };
}

export default async function GuideArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const typedLocale = locale as AppLocale;
  const isRu = typedLocale === "ru";

  const guide = await getGuideArticle(typedLocale, slug);
  if (!guide) {
    notFound();
  }

  const otherGuides = getAllGuideMetas(typedLocale).filter(
    (item) => item.slug !== slug
  );
  const allComparisons = getAllComparisonMetas(typedLocale);
  const relatedComparisons = (GUIDE_RELATED_COMPARISONS[slug] ?? [])
    .map((s) => allComparisons.find((c) => c.slug === s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const pageUrl = `${SITE_URL}/${typedLocale}/guides/${slug}`;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: guide.title,
    description: guide.description,
    datePublished: guide.updatedAt,
    dateModified: guide.updatedAt,
    inLanguage: typedLocale,
    keywords: guide.keywords.join(", "),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    author: {
      "@type": "Person",
      name: "Art Gurianov",
      url: "https://github.com/ArtGurianov",
    },
    publisher: {
      "@type": "Organization",
      name: "LIRCI",
      url: SITE_URL,
    },
  };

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
        name: isRu ? "Гайды" : "Guides",
        item: `${SITE_URL}/${typedLocale}/guides`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: guide.headline,
        item: pageUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-8">
          <Link
            href="/guides"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {isRu ? "Все практические гайды" : "All engineering guides"}
          </Link>
        </div>

        <header className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="default">{guide.category}</Badge>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <Calendar className="size-3" />
              {guide.updatedAt}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <Clock className="size-3" />
              {guide.readingTime}
            </span>
            <span className="font-mono text-[11px] text-signal-amber">
              LIRCI v{LIRCI_VERSION}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-5xl">
            {guide.title}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {guide.description}
          </p>
        </header>

        {/* Summary & Prerequisites */}
        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-signal-amber/30 bg-signal-amber/[0.04] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal-amber">
              {isRu ? "Что вы сделаете" : "What you'll accomplish"}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {guide.summary}
            </p>
          </div>

          {guide.prerequisites.length > 0 && (
            <div className="rounded-lg border border-border bg-card p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                {isRu ? "Что понадобится" : "Prerequisites"}
              </p>
              <ul className="mt-2.5 space-y-2 text-xs text-muted-foreground">
                {guide.prerequisites.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-signal-emerald" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Main 2-column content */}
        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
          <article className="min-w-0">
            <div
              className="lirci-prose"
              dangerouslySetInnerHTML={{ __html: guide.html }}
            />
          </article>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            {guide.headings.length > 0 && (
              <nav
                aria-label={isRu ? "Содержание" : "Table of contents"}
                className="rounded-lg border border-border bg-card p-4"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  {isRu ? "На этой странице" : "On this page"}
                </p>
                <ul className="mt-3 space-y-2 text-xs">
                  {guide.headings.map((h) => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        className="block leading-snug text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {guide.relatedDocs.length > 0 && (
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  {isRu ? "Связанная документация" : "Related reference"}
                </p>
                <ul className="mt-3 space-y-2 text-xs">
                  {guide.relatedDocs.map((doc) => (
                    <li key={doc.href}>
                      <Link
                        href={doc.href}
                        className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-signal-amber"
                      >
                        <BookOpen className="size-3 shrink-0" />
                        <span>{doc.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedComparisons.length > 0 && (
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  {isRu ? "Сравнения по теме" : "Related comparisons"}
                </p>
                <ul className="mt-3 space-y-2 text-xs">
                  {relatedComparisons.map((cmp) => (
                    <li key={cmp.slug}>
                      <Link
                        href={`/compare/${cmp.slug}`}
                        className="inline-flex items-start gap-1.5 text-muted-foreground transition-colors hover:text-signal-amber"
                      >
                        <Scale className="mt-0.5 size-3 shrink-0" />
                        <span className="leading-snug">{cmp.headline}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-lg border border-signal-amber/25 bg-card p-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-signal-amber">
                LIRCI v{LIRCI_VERSION}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {isRu
                  ? "Установите LIRCI через Homebrew и воспроизведите сценарий локально на Apple Silicon."
                  : "Install LIRCI via Homebrew and reproduce this workflow locally on Apple Silicon."}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Button asChild size="sm" className="w-full justify-between">
                  <Link href="/docs/getting-started">
                    {isRu ? "Быстрый старт" : "Get Started"}
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  variant="ghost"
                  className="w-full justify-between text-xs"
                >
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub · ArtGurianov/lirci
                    <ExternalLink className="size-3" />
                  </a>
                </Button>
              </div>
            </div>
          </aside>
        </div>

        {/* Cross-linking to other guides */}
        {otherGuides.length > 0 && (
          <section className="mt-16 border-t border-border pt-12">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal-amber">
              {isRu ? "Другие практические гайды" : "More Engineering Guides"}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-foreground">
              {isRu ? "Что прочитать дальше" : "Continue reading"}
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {otherGuides.map((item) => (
                <Link
                  key={item.slug}
                  href={`/guides/${item.slug}`}
                  className="group flex flex-col justify-between rounded-lg border border-border bg-card p-5 transition-colors hover:border-signal-amber/40"
                >
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                      {item.category}
                    </p>
                    <h3 className="mt-1.5 font-display text-sm font-semibold text-foreground transition-colors group-hover:text-signal-amber">
                      {item.headline}
                    </h3>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-signal-amber">
                    {isRu ? "Читать" : "Read guide"}
                    <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
