import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Scale } from "lucide-react";
import { routing, type AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { DOC_PAGES, getDocBySlug } from "@/data/docs";
import { CodeBlock } from "@/components/code-block";
import { Badge } from "@/components/ui/badge";
import { getAllComparisonMetas } from "@/lib/compare-articles";
import {
  DOC_RELATED_COMPARISONS,
  DOC_RELATED_GUIDES,
} from "@/lib/contextual-links";
import { getAllGuideMetas } from "@/lib/guides";
import {
  buildPageMetadata,
  GITHUB_URL,
  LIRCI_VERSION,
  serializeJsonLd,
  SITE_UPDATED_AT,
  SITE_URL,
} from "@/lib/site";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    DOC_PAGES.map((page) => ({
      locale,
      slug: page.slug,
    }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = getDocBySlug(slug);
  if (!page) return {};
  const typedLocale = locale as AppLocale;

  return buildPageMetadata({
    locale: typedLocale,
    path: `/docs/${slug}`,
    title: page.title[typedLocale],
    description: page.description[typedLocale],
    type: "article",
  });
}

export default async function DocDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const typedLocale = locale as AppLocale;

  const page = getDocBySlug(slug);
  if (!page) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "docs" });
  const isRu = typedLocale === "ru";
  const index = DOC_PAGES.findIndex((p) => p.slug === slug);
  const prev = index > 0 ? DOC_PAGES[index - 1] : null;
  const next = index < DOC_PAGES.length - 1 ? DOC_PAGES[index + 1] : null;

  const relatedGuideSlugs = DOC_RELATED_GUIDES[slug] ?? [];
  const allGuides = getAllGuideMetas(typedLocale);
  const relatedGuides = relatedGuideSlugs
    .map((s) => allGuides.find((g) => g.slug === s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const relatedCompareSlugs = DOC_RELATED_COMPARISONS[slug] ?? [];
  const allComparisons = getAllComparisonMetas(typedLocale);
  const relatedComparisons = relatedCompareSlugs
    .map((s) => allComparisons.find((c) => c.slug === s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: page.title[typedLocale],
    description: page.description[typedLocale],
    dateModified: SITE_UPDATED_AT.toISOString().slice(0, 10),
    url: `${SITE_URL}/${typedLocale}/docs/${slug}`,
    inLanguage: typedLocale,
    version: LIRCI_VERSION,
    author: {
      "@type": "Person",
      name: "Art Gurianov",
    },
    isPartOf: {
      "@type": "WebSite",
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
        name: t("sidebarTitle"),
        item: `${SITE_URL}/${typedLocale}/docs`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: page.title[typedLocale],
        item: `${SITE_URL}/${typedLocale}/docs/${slug}`,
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

      <article className="min-w-0">
        <header className="border-b border-border pb-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">
              {String(page.order).padStart(2, "0")} ·{" "}
              {page.category[typedLocale]}
            </Badge>
            <Badge variant="outline">v{LIRCI_VERSION}</Badge>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
            {page.title[typedLocale]}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {page.description[typedLocale]}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {t("onThisPage")}:
            </span>
            {page.sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="rounded border border-border bg-[#060708] px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {section.heading[typedLocale]}
              </a>
            ))}
          </div>
        </header>

        <div className="mt-8 space-y-10">
          {page.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-20 space-y-3"
            >
              <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
                {section.heading[typedLocale]}
              </h2>

              {section.paragraphs?.[typedLocale].map((text) => (
                <p
                  key={text}
                  className="text-sm leading-7 text-muted-foreground sm:text-[15px]"
                >
                  {text}
                </p>
              ))}

              {section.bullets ? (
                <ul className="space-y-2.5 pt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {section.bullets[typedLocale].map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {section.links ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {section.links.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-[#060708] px-3 py-1.5 font-mono text-xs text-primary transition-colors hover:border-primary/50"
                    >
                      <span>{link.label[typedLocale]}</span>
                      <ExternalLink className="size-3" />
                    </a>
                  ))}
                </div>
              ) : null}

              {section.code ? (
                <CodeBlock
                  label={section.code.label}
                  snippet={section.code.snippet}
                />
              ) : null}

              {section.callout ? (
                <div
                  className={cn(
                    "mt-4 rounded-md border p-4 text-sm",
                    section.callout.tone === "amber" &&
                      "border-primary/35 bg-primary/[0.06]",
                    section.callout.tone === "emerald" &&
                      "border-signal-emerald/35 bg-signal-emerald/[0.06]",
                    section.callout.tone === "crimson" &&
                      "border-signal-crimson/35 bg-signal-crimson/[0.06]"
                  )}
                >
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-foreground">
                    {section.callout.title[typedLocale]}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {section.callout.body[typedLocale]}
                  </p>
                </div>
              ) : null}
            </section>
          ))}
        </div>

        {(relatedGuides.length > 0 || relatedComparisons.length > 0) && (
          <section className="mt-12 rounded-lg border border-border bg-card p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-signal-amber">
              {isRu
                ? "Практические гайды и сравнения по теме"
                : "Related Practical Guides & Comparisons"}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {relatedGuides.map((guide) => (
                <Link
                  key={guide.slug}
                  href={`/guides/${guide.slug}`}
                  className="group rounded-md border border-border bg-[#060708] p-3.5 transition-colors hover:border-signal-amber/50"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-signal-amber">
                    <BookOpen className="size-3" />
                    {isRu ? "Гайд" : "Guide"} · {guide.category}
                  </span>
                  <span className="mt-1.5 block font-display text-sm font-semibold text-foreground transition-colors group-hover:text-signal-amber">
                    {guide.headline}
                  </span>
                </Link>
              ))}
              {relatedComparisons.map((cmp) => (
                <Link
                  key={cmp.slug}
                  href={`/compare/${cmp.slug}`}
                  className="group rounded-md border border-border bg-[#060708] p-3.5 transition-colors hover:border-signal-amber/50"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                    <Scale className="size-3" />
                    {isRu ? "Сравнение" : "Comparison"}
                  </span>
                  <span className="mt-1.5 block font-display text-sm font-semibold text-foreground transition-colors group-hover:text-signal-amber">
                    {cmp.headline}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-12 border-t border-border pt-6">
          <a
            href={`${GITHUB_URL}/tree/v${LIRCI_VERSION}/docs`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            {t("editOnGithub")}
            <ExternalLink className="size-3" />
          </a>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {prev ? (
              <Link
                href={`/docs/${prev.slug}`}
                className="group rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/50"
              >
                <span className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <ArrowLeft className="size-3" />
                  {t("previous")}
                </span>
                <span className="mt-1.5 block font-display text-sm font-semibold text-foreground group-hover:text-primary">
                  {prev.title[typedLocale]}
                </span>
              </Link>
            ) : (
              <div />
            )}

            {next ? (
              <Link
                href={`/docs/${next.slug}`}
                className="group rounded-lg border border-border bg-card p-4 text-right transition-colors hover:border-primary/50"
              >
                <span className="inline-flex items-center justify-end gap-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  {t("next")}
                  <ArrowRight className="size-3" />
                </span>
                <span className="mt-1.5 block font-display text-sm font-semibold text-foreground group-hover:text-primary">
                  {next.title[typedLocale]}
                </span>
              </Link>
            ) : (
              <div />
            )}
          </div>
        </div>
      </article>
    </>
  );
}
