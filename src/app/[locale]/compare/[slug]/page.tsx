import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  ExternalLink,
  Calendar,
  BookOpen,
} from "lucide-react";
import { routing, type AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  getAllComparisonMetas,
  getAllComparisonSlugs,
  getComparisonArticle,
} from "@/lib/compare-articles";
import { COMPARE_RELATED_GUIDES } from "@/lib/contextual-links";
import { getAllGuideMetas } from "@/lib/guides";
import {
  buildPageMetadata,
  GITHUB_URL,
  LIRCI_VERSION,
  serializeJsonLd,
  SITE_URL,
} from "@/lib/site";

export function generateStaticParams() {
  const slugs = getAllComparisonSlugs();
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
  const article = await getComparisonArticle(typedLocale, slug);
  if (!article) return {};

  const base = buildPageMetadata({
    locale: typedLocale,
    path: `/compare/${slug}`,
    title: article.title,
    description: article.description,
    type: "article",
  });

  return {
    ...base,
    keywords: article.keywords,
  };
}

export default async function ComparisonArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const typedLocale = locale as AppLocale;
  const isRu = typedLocale === "ru";

  const article = await getComparisonArticle(typedLocale, slug);
  if (!article) {
    notFound();
  }

  const related = getAllComparisonMetas(typedLocale).filter(
    (item) => item.slug !== slug
  );
  const allGuides = getAllGuideMetas(typedLocale);
  const relatedGuides = (COMPARE_RELATED_GUIDES[slug] ?? [])
    .map((s) => allGuides.find((g) => g.slug === s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const pageUrl = `${SITE_URL}/${typedLocale}/compare/${slug}`;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: article.title,
    description: article.description,
    datePublished: article.updatedAt,
    dateModified: article.updatedAt,
    inLanguage: typedLocale,
    keywords: article.keywords.join(", "),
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
        name: isRu ? "Сравнение" : "Compare",
        item: `${SITE_URL}/${typedLocale}/compare`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.headline,
        item: pageUrl,
      },
    ],
  };

  const faqJsonLd =
    article.faq.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: article.faq.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.a,
            },
          })),
        }
      : null;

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
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
        />
      )}

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-8">
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {isRu ? "Все сравнения и матрица" : "All comparisons & matrix"}
          </Link>
        </div>

        <header className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="default">{article.competitorCategory}</Badge>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <Calendar className="size-3" />
              {article.updatedAt}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <Clock className="size-3" />
              {article.readingTime}
            </span>
            <span className="font-mono text-[11px] text-signal-amber">
              LIRCI v{LIRCI_VERSION}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-5xl">
            {article.title}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {article.description}
          </p>
        </header>

        {/* Executive TL;DR */}
        <section
          aria-label="TL;DR"
          className="mt-8 rounded-lg border border-signal-amber/30 bg-signal-amber/[0.04] p-5 sm:p-6"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal-amber">
            {isRu ? "Краткий вердикт (TL;DR)" : "Executive Verdict (TL;DR)"}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-foreground sm:text-base">
            {article.tldr}
          </p>
        </section>

        {/* Quick Comparison Snapshot */}
        {article.quickFacts.length > 0 && (
          <section className="mt-8 overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border bg-[#111419] px-5 py-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                {isRu ? "Быстрая сводка" : "At-a-Glance Comparison"}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-[#0d1014]">
                    <th className="px-5 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                      {isRu ? "Критерий" : "Dimension"}
                    </th>
                    <th className="px-5 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-signal-amber">
                      LIRCI v{LIRCI_VERSION}
                    </th>
                    <th className="px-5 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-foreground">
                      {article.competitor}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {article.quickFacts.map((fact) => (
                    <tr key={fact.axis}>
                      <td className="px-5 py-3 font-medium text-foreground whitespace-nowrap">
                        {fact.axis}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {fact.lirci}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {fact.competitor}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Main 2-column content */}
        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
          <article className="min-w-0">
            <div
              className="lirci-prose"
              dangerouslySetInnerHTML={{ __html: article.html }}
            />

            {/* Article FAQ */}
            {article.faq.length > 0 && (
              <section className="mt-14 border-t border-border pt-10">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal-amber">
                  FAQ
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-foreground">
                  {isRu
                    ? `Частые вопросы: ${article.headline}`
                    : `Frequently Asked Questions: ${article.headline}`}
                </h2>
                <Accordion type="single" collapsible className="mt-6">
                  {article.faq.map((item, idx) => (
                    <AccordionItem key={item.q} value={`faq-${idx}`}>
                      <AccordionTrigger className="text-left text-sm font-medium text-foreground">
                        {item.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                        {item.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            )}

            {/* Verified Sources */}
            {article.sources.length > 0 && (
              <section className="mt-12 rounded-lg border border-border bg-card p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  {isRu
                    ? "Источники и официальная документация"
                    : "Sources & Official Documentation"}
                </p>
                <ul className="mt-3 space-y-2 text-xs">
                  {article.sources.map((src) => (
                    <li key={src.url}>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-signal-amber"
                      >
                        <ExternalLink className="size-3 shrink-0" />
                        <span>{src.label}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </article>

          {/* Sticky Right Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            {article.headings.length > 0 && (
              <nav
                aria-label={isRu ? "Содержание" : "Table of contents"}
                className="rounded-lg border border-border bg-card p-4"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  {isRu ? "На этой странице" : "On this page"}
                </p>
                <ul className="mt-3 space-y-2 text-xs">
                  {article.headings.map((h) => (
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

            <div className="rounded-lg border border-signal-amber/25 bg-card p-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-signal-amber">
                LIRCI v{LIRCI_VERSION}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {isRu
                  ? "Agent-native локальный CI на Apple Silicon с Lima VM, Attested Resume и stdlib MCP-сервером."
                  : "Agent-native local CI on Apple Silicon with managed Lima VMs, Attested Resume, and a stdlib MCP server."}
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
                  variant="outline"
                  className="w-full justify-between"
                >
                  <Link href="/docs/mcp-server">
                    {isRu ? "Документация MCP" : "MCP Server Docs"}
                    <BookOpen className="size-3.5" />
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

            {relatedGuides.length > 0 && (
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  {isRu ? "Практические гайды" : "Practical Guides"}
                </p>
                <ul className="mt-3 space-y-2.5 text-xs">
                  {relatedGuides.map((guide) => (
                    <li key={guide.slug}>
                      <Link
                        href={`/guides/${guide.slug}`}
                        className="group inline-flex items-start gap-1.5 text-muted-foreground transition-colors hover:text-signal-amber"
                      >
                        <BookOpen className="mt-0.5 size-3 shrink-0 text-signal-amber" />
                        <span className="leading-snug">{guide.headline}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>

        {/* Cross-linking to other comparison articles */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-border pt-12">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal-amber">
              {isRu ? "Другие сравнения" : "More Comparison Guides"}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-foreground">
              {isRu
                ? "Сравните LIRCI с другими инструментами CI"
                : "Compare LIRCI with other CI tools"}
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/compare/${item.slug}`}
                  className="group flex flex-col justify-between rounded-lg border border-border bg-card p-5 transition-colors hover:border-signal-amber/40"
                >
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                      {item.competitorCategory}
                    </p>
                    <h3 className="mt-1.5 font-display text-base font-semibold text-foreground group-hover:text-signal-amber transition-colors">
                      {item.headline}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-signal-amber">
                    {isRu ? "Читать разбор" : "Read comparison"}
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
