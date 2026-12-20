import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  Cpu,
  Shield,
  FileCheck2,
  GitBranch,
  BookOpen,
  Scale,
  CheckCircle2,
} from "lucide-react";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { GitHubStars } from "@/components/github-stars";
import { CopyCommand } from "@/components/copy-command";
import { DagSimulator } from "@/components/dag-simulator";
import { CompetitorTable } from "@/components/competitor-table";
import {
  RevealSection,
  StaggerGrid,
  StaggerItem,
  CornerCrosshairs,
} from "@/components/motion-primitives";
import { fetchGitHubStats } from "@/lib/github";
import { FAQ_ITEMS } from "@/data/faq";
import { GITHUB_URL, LIRCI_VERSION, SITE_URL } from "@/lib/site";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const typedLocale = locale as AppLocale;

  const [hero, thesis, sim, proof, features, cmp, faq, cta, stats] =
    await Promise.all([
      getTranslations({ locale, namespace: "hero" }),
      getTranslations({ locale, namespace: "thesis" }),
      getTranslations({ locale, namespace: "simulator" }),
      getTranslations({ locale, namespace: "proof" }),
      getTranslations({ locale, namespace: "features" }),
      getTranslations({ locale, namespace: "comparison" }),
      getTranslations({ locale, namespace: "faq" }),
      getTranslations({ locale, namespace: "cta" }),
      fetchGitHubStats(),
    ]);

  const featureItems = features.raw("items") as Array<{
    code: string;
    title: string;
    body: string;
  }>;

  const installCommand =
    "brew tap artgurianov/tap && brew install artgurianov/tap/lirci";

  const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "LIRCI",
    alternateName: "Local Isolated Resumable CI",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "macOS (Apple Silicon)",
    softwareVersion: LIRCI_VERSION,
    license: "https://www.apache.org/licenses/LICENSE-2.0",
    url: `${SITE_URL}/${typedLocale}`,
    codeRepository: GITHUB_URL,
    downloadUrl: `${GITHUB_URL}/releases/tag/v${LIRCI_VERSION}`,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Person",
      name: "Art Gurianov",
      url: "https://github.com/ArtGurianov",
    },
    description: hero("subhead"),
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q[typedLocale],
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a[typedLocale],
      },
    })),
  };

  const thesisCards = [
    { icon: Cpu, title: thesis("card1Title"), body: thesis("card1Body") },
    { icon: Shield, title: thesis("card2Title"), body: thesis("card2Body") },
    { icon: FileCheck2, title: thesis("card3Title"), body: thesis("card3Body") },
    { icon: GitBranch, title: thesis("card4Title"), body: thesis("card4Body") },
  ];

  const cases = [
    {
      tag: proof("case1Tag"),
      metric: proof("case1Metric"),
      title: proof("case1Title"),
      body: proof("case1Body"),
    },
    {
      tag: proof("case2Tag"),
      metric: proof("case2Metric"),
      title: proof("case2Title"),
      body: proof("case2Body"),
    },
    {
      tag: proof("case3Tag"),
      metric: proof("case3Metric"),
      title: proof("case3Title"),
      body: proof("case3Body"),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border bg-instrument-grid">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px hairline-top"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-10%,rgba(245,165,36,0.08),transparent_65%)]"
        />

        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="max-w-3xl">
            <RevealSection>
              <div className="mb-6 flex flex-wrap items-center gap-2.5">
                <Badge variant="default" className="py-1">
                  <span className="size-1.5 rounded-full bg-primary" />
                  {hero("eyebrow")}
                </Badge>
                <Badge variant="emerald" className="py-1">
                  v{LIRCI_VERSION}
                </Badge>
              </div>
            </RevealSection>

            <RevealSection delay={0.05}>
              <h1 className="font-display text-4xl font-bold leading-[1.03] tracking-[-0.035em] text-foreground sm:text-6xl lg:text-[68px]">
                {hero("headlineLine1")}
                <br />
                <span className="text-primary">{hero("headlineLine2")}</span>
              </h1>
            </RevealSection>

            <RevealSection delay={0.1}>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {hero("subhead")}
              </p>
            </RevealSection>

            <RevealSection delay={0.15}>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <GitHubStars
                  initialStars={stats.stars}
                  label={hero("ctaGithub")}
                  variant="prominent"
                />
                <Button asChild variant="secondary" size="lg">
                  <Link href="/docs/getting-started">
                    <BookOpen className="size-4" />
                    {hero("ctaDocs")}
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/compare">
                    <Scale className="size-4" />
                    {hero("ctaCompare")}
                  </Link>
                </Button>
              </div>
            </RevealSection>

            <RevealSection delay={0.2}>
              <div className="mt-8 max-w-2xl">
                <CopyCommand
                  label={hero("installLabel")}
                  command={installCommand}
                  copyLabel={hero("copy")}
                  copiedLabel={hero("copied")}
                />
              </div>
            </RevealSection>
          </div>

          {/* Hardware Spec Ribbon */}
          <RevealSection delay={0.25}>
            <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
              {[
                hero("specPlatform"),
                hero("specCost"),
                hero("specLicense"),
                hero("specStatus"),
              ].map((spec) => (
                <div
                  key={spec}
                  className="flex items-center gap-2 bg-[#0B0C0E] px-4 py-3 font-mono text-[11.5px] text-foreground/90"
                >
                  <CheckCircle2 className="size-3.5 shrink-0 text-signal-emerald" />
                  <span>{spec}</span>
                </div>
              ))}
            </div>
          </RevealSection>
        </div>
      </section>

      {/* AI-ERA VERIFICATION BOTTLENECK */}
      <section className="border-b border-border py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealSection className="max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
              {thesis("eyebrow")}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
              {thesis("title")}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              {thesis("body")}
            </p>
          </RevealSection>

          <StaggerGrid className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {thesisCards.map((card) => {
              const Icon = card.icon;
              return (
                <StaggerItem key={card.title}>
                  <div className="group relative flex h-full flex-col rounded-lg border border-border bg-card p-5 transition-colors hover:border-[#313740]">
                    <div className="flex size-9 items-center justify-center rounded-md border border-border bg-[#060708] text-primary transition-colors group-hover:border-primary/40">
                      <Icon className="size-4" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-semibold tracking-tight text-foreground">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {card.body}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* INTERACTIVE ATTESTED RESUME SIMULATOR */}
      <section
        id="simulator"
        className="scroll-mt-16 border-b border-border bg-[#060708] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealSection className="max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
              {sim("eyebrow")}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
              {sim("title")}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              {sim("subtitle")}
            </p>
          </RevealSection>

          <RevealSection delay={0.1} className="mt-10">
            <DagSimulator />
          </RevealSection>
        </div>
      </section>

      {/* REAL PRODUCTION VALIDATION (3 ANONYMIZED REPOS) */}
      <section className="border-b border-border py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealSection className="max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal-emerald">
              {proof("eyebrow")}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
              {proof("title")}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              {proof("subtitle")}
            </p>
          </RevealSection>

          <StaggerGrid className="mt-12 grid gap-5 lg:grid-cols-3">
            {cases.map((item) => (
              <StaggerItem key={item.tag}>
                <div className="relative flex h-full flex-col justify-between rounded-lg border border-border bg-card p-6">
                  <CornerCrosshairs />
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                      {item.tag}
                    </p>
                    <div className="mt-3 inline-flex rounded border border-signal-emerald/30 bg-signal-emerald/10 px-2.5 py-1 font-mono text-xs font-medium text-signal-emerald tabular-nums">
                      {item.metric}
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {item.body}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* ENGINE CAPABILITIES */}
      <section className="border-b border-border bg-[#060708] bg-micro-dots py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealSection className="max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
              {features("eyebrow")}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
              {features("title")}
            </h2>
          </RevealSection>

          <StaggerGrid className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featureItems.map((item) => (
              <StaggerItem key={item.code}>
                <div className="flex h-full flex-col rounded-lg border border-border bg-card/95 p-5 transition-colors hover:border-[#323842]">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-primary">
                    {item.code}
                  </span>
                  <h3 className="mt-3 font-display text-base font-semibold tracking-tight text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* COMPETITOR COMPARISON */}
      <section id="compare" className="scroll-mt-16 border-b border-border py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealSection className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
                {cmp("eyebrow")}
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
                {cmp("title")}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                {cmp("subtitle")}
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
              <Link href="/compare">
                {cmp("fullMatrixCta")}
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </RevealSection>

          <RevealSection delay={0.1} className="mt-10">
            <CompetitorTable showLimits />
          </RevealSection>
        </div>
      </section>

      {/* FAQ (AEO-READY) */}
      <section className="border-b border-border bg-[#060708] py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <RevealSection>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
              {faq("eyebrow")}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
              {faq("title")}
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              {faq("subtitle")}
            </p>
          </RevealSection>

          <RevealSection delay={0.08} className="mt-8">
            <div className="rounded-lg border border-border bg-card px-5 sm:px-6">
              <Accordion type="single" collapsible defaultValue="what-is-lirci">
                {FAQ_ITEMS.map((item) => (
                  <AccordionItem key={item.id} value={item.id}>
                    <AccordionTrigger>{item.q[typedLocale]}</AccordionTrigger>
                    <AccordionContent>{item.a[typedLocale]}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden py-20 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_100%,rgba(245,165,36,0.08),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
          <RevealSection>
            <Badge variant="default">{cta("eyebrow")}</Badge>
            <h2 className="mt-5 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
              {cta("title")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
              {cta("subtitle")}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <GitHubStars
                initialStars={stats.stars}
                label={cta("buttonStar")}
                variant="prominent"
              />
              <Button asChild variant="secondary" size="lg">
                <Link href="/docs/getting-started">
                  {cta("buttonDocs")}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </RevealSection>
        </div>
      </section>
    </>
  );
}
