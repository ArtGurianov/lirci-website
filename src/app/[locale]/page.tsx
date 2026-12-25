import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  Cpu,
  RotateCcw,
  FileCheck2,
  GitBranch,
  Download,
  CheckCircle2,
  Compass,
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
import { AttestedResumeDiagram } from "@/components/attested-resume-diagram";
import { DagSimulator } from "@/components/dag-simulator";
import { CAPABILITY_AXES } from "@/data/competitors";
import { CompetitorTable } from "@/components/competitor-table";
import {
  RevealSection,
  StaggerGrid,
  StaggerItem,
  CornerCrosshairs,
} from "@/components/motion-primitives";
import { fetchGitHubStats } from "@/lib/github";
import { FAQ_ITEMS } from "@/data/faq";
import {
  GITHUB_URL,
  HOMEBREW_INSTALL_SNIPPET,
  LIRCI_VERSION,
  serializeJsonLd,
  SITE_URL,
} from "@/lib/site";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const typedLocale = locale as AppLocale;

  const [hero, batch, thesis, sim, proof, story, features, cmp, faq, cta, stats] =
    await Promise.all([
      getTranslations({ locale, namespace: "hero" }),
      getTranslations({ locale, namespace: "batch" }),
      getTranslations({ locale, namespace: "thesis" }),
      getTranslations({ locale, namespace: "simulator" }),
      getTranslations({ locale, namespace: "proof" }),
      getTranslations({ locale, namespace: "story" }),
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

  const roadmapShipped = story.raw("shipped") as string[];
  const roadmapNext = story.raw("next") as string[];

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
    featureList: [batch("title"), "Attested Resume", "Local Linux CI on Apple Silicon"],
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
    { icon: RotateCcw, title: thesis("card2Title"), body: thesis("card2Body") },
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      {/* HERO — 100% visible in static SSR HTML */}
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
            <div className="mb-6 flex flex-wrap items-center gap-2.5">
              <Badge variant="default" className="py-1">
                <span className="size-1.5 rounded-full bg-primary" />
                {hero("eyebrow")}
              </Badge>
              <Link href="/changelog">
                <Badge variant="emerald" className="py-1">
                  v{LIRCI_VERSION}
                </Badge>
              </Link>
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.03] tracking-[-0.035em] text-foreground sm:text-6xl lg:text-[68px]">
              {hero("headlineLine1")}
              <br />
              <span className="text-primary">{hero("headlineLine2")}</span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {hero("subhead")}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/docs/getting-started#install">
                  <Download aria-hidden="true" className="size-4" />
                  {hero("ctaStart")}
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/docs/batch-ci">
                  {hero("ctaBatch")}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
              <GitHubStars
                initialStars={stats.stars}
                label={hero("ctaGithub")}
                variant="secondary"
              />
            </div>

            <div className="mt-8 max-w-2xl">
              <CopyCommand
                label={hero("installLabel")}
                command={HOMEBREW_INSTALL_SNIPPET}
                copyLabel={hero("copy")}
                copiedLabel={hero("copied")}
              />
            </div>
          </div>

          {/* Hardware Spec Ribbon */}
          <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
            {[
              hero("specPlatform"),
              hero("specCost"),
              hero("specLicense"),
              hero("specTrust"),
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
        </div>
      </section>

      <section id="batch-ci" aria-labelledby="batch-ci-title" className="border-b border-border">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:items-center lg:py-20">
          <div>
            <h2 id="batch-ci-title" className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {batch("title")}
            </h2>
            <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">{batch("body")}</p>
            <figure className="mt-6">
              <ol aria-label={batch("flowLabel")} className="flex flex-col items-start gap-2 font-mono text-sm sm:flex-row sm:items-center sm:gap-3">
                {["PR A + PR B", "Integration PR", "Batch Review"].map((stage, index) => (
                  <li key={stage} className="flex items-center gap-2 sm:gap-3">
                    {index > 0 && <ArrowRight aria-hidden="true" className="size-4 rotate-90 text-primary sm:rotate-0" />}
                    <span className={index === 2 ? "text-primary" : "text-foreground"}>{stage}</span>
                  </li>
                ))}
              </ol>
              <figcaption className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {batch("reportLabel")} <code className="mt-1 block font-mono text-signal-emerald">standalone_tested: false</code>
                <span className="mt-1 block">{batch("scope")}</span>
              </figcaption>
            </figure>
            <dl className="mt-7 space-y-4">
              {(["prepare", "plan", "review"] as const).map((step) => (
                <div key={step} className="grid gap-1 border-l border-primary/40 pl-4">
                  <dt className="font-mono text-sm text-primary">{batch(`${step}Title`)}</dt>
                  <dd className="text-sm leading-relaxed text-muted-foreground">{batch(`${step}Body`)}</dd>
                </div>
              ))}
            </dl>
            <Link href="/guides/github-pr-batch-ci" className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
              {batch("readGuide")} <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <aside className="overflow-hidden rounded-md border border-border bg-[#0B0C0E]">
            <h3 className="border-b border-border px-5 py-4 font-mono text-xs font-medium uppercase tracking-wide text-primary">{batch("pilotTitle")}</h3>
            <dl className="grid grid-cols-[1fr_1fr_1.4fr] divide-x divide-border border-b border-border">
              {([
                ["11", "pilotMembers"],
                ["4", "pilotRuns"],
                [batch("clock"), "pilotTime"],
              ] as const).map(([value, label]) => (
                <div key={label} className="flex flex-col px-2 py-5 sm:px-5">
                  <dt className="order-2 mt-2 text-xs leading-tight text-muted-foreground">{batch(label)}</dt>
                  <dd className="font-mono text-lg font-semibold text-signal-emerald sm:text-2xl">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="space-y-3 px-5 py-5 text-sm leading-relaxed text-muted-foreground">
              <p>{batch("pilotNote")}</p>
              <p><strong className="text-foreground">{batch("estimateLabel")}</strong> {batch("estimate")}</p>
            </div>
          </aside>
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

          <div className="mt-10 space-y-8">
            <AttestedResumeDiagram />
            <DagSimulator />
          </div>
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
              {features("eyebrow")} · v{LIRCI_VERSION}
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

      {/* FEATURE COMPARISON */}
      <section
        id="compare"
        className="scroll-mt-16 border-b border-border py-20 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
                {cmp("eyebrow")}
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
                {cmp("title")}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                {cmp("subtitle", { count: CAPABILITY_AXES.length })}
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="w-fit shrink-0"
            >
              <Link href="/compare">
                {cmp("fullMatrixCta")}
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>

          <div className="mt-10">
            <CompetitorTable showLimits />
          </div>
        </div>
      </section>

      {/* WHY I BUILT LIRCI + ENGINEERING ROADMAP */}
      <section className="border-b border-border bg-[#060708] py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
                {story("eyebrow")}
              </p>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
                {story("title")}
              </h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-[15px]">
                {story("p1")}
              </p>
              <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-[15px]">
                {story("p2")}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card p-6">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-primary">
                    {story("roadmapEyebrow")}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-foreground">
                    {story("roadmapTitle")}
                  </h3>
                </div>
                <Compass className="size-5 text-primary" />
              </div>

              <div className="mt-5 grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-signal-emerald">
                    {story("shippedLabel")} · v{LIRCI_VERSION}
                  </p>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted-foreground">
                    {roadmapShipped.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-signal-emerald" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-primary">
                    {story("nextLabel")}
                  </p>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted-foreground">
                    {roadmapNext.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ (AEO-READY) */}
      <section className="border-b border-border py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
            {faq("eyebrow")}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
            {faq("title")}
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            {faq("subtitle")}
          </p>

          <div className="mt-8 rounded-lg border border-border bg-card px-5 sm:px-6">
            <Accordion type="single" collapsible defaultValue="what-is-lirci">
              {FAQ_ITEMS.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger>{item.q[typedLocale]}</AccordionTrigger>
                  <AccordionContent>{item.a[typedLocale]}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden bg-[#060708] py-20 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_100%,rgba(245,165,36,0.08),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
          <Badge variant="default">{cta("eyebrow")}</Badge>
          <h2 className="mt-5 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
            {cta("title")}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            {cta("subtitle")}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/docs/getting-started">
                {cta("buttonDocs")}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <GitHubStars
              initialStars={stats.stars}
              label={cta("buttonStar")}
              variant="secondary"
            />
          </div>
        </div>
      </section>
    </>
  );
}
