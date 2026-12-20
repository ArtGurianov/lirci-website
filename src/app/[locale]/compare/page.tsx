import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, CheckCircle2, MinusCircle } from "lucide-react";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { CompetitorTable } from "@/components/competitor-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { buildPageMetadata, SITE_URL } from "@/lib/site";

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
    path: "/compare",
    title: t("compareTitle"),
    description: t("compareDescription"),
  });
}

export default async function ComparePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const typedLocale = locale as AppLocale;
  const cmp = await getTranslations({ locale, namespace: "comparison" });

  const isRu = typedLocale === "ru";

  const chooseLirci = isRu
    ? [
        "Вы работаете на Apple Silicon Mac над приватными репозиториями с большим числом тестов (особенно с AI-агентами).",
        "Нужна выделенная Linux VM на проект (без монтирования проекта/хоста, с hostLoopback: false) и эфемерные PostgreSQL/Redis-сервисы.",
        "Важны content-addressed SHA-256 квитанции и policy-verified переиспользование успешных шардов на точном SHA.",
        "Хочется $0 облачных минут и независимость от GitHub, GitLab или Bitbucket.",
      ]
    : [
        "You develop on Apple Silicon macOS across private repositories with heavy test suites (especially AI-assisted workflows).",
        "You want a dedicated Linux VM per project (no project/home mounts, hostLoopback: false) with ephemeral PostgreSQL/Redis and Rosetta AMD64 builds.",
        "You want content-addressed SHA-256 receipts and policy-verified attested resume of unchanged shards on the exact commit.",
        "You want $0 cloud CI minutes and local execution independent of GitHub, GitLab, or Bitbucket.",
      ];

  const chooseOther = isRu
    ? [
        "Нужно запускать недоверенные PR из публичных форков → используйте GitHub Actions (Cloud) или RunsOn / Blacksmith.",
        "Команда разрабатывает на Linux или Windows → смотрите nektos/act (для GHA YAML) или Dagger (для пайплайнов в коде).",
        "Нужен обязательный branch-protection merge-gate из коробки без собственного контроллера → используйте облачный CI или self-hosted runner.",
        "Нужны нативные Windows/GPU раннеры или весь GitHub Actions Marketplace → используйте облачный GitHub Actions.",
      ]
    : [
        "You accept untrusted pull requests from public forks → use GitHub Actions (Cloud) or RunsOn / Blacksmith.",
        "Your team develops on Linux or Windows machines → look at nektos/act (for GHA YAML) or Dagger (for programmable pipelines).",
        "You need authoritative branch-protection enforcement out of the box without running a host controller → use cloud CI or self-hosted runners.",
        "You rely on Windows/GPU runners or the full GitHub Actions Marketplace → stay on hosted GitHub Actions.",
      ];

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
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-3xl">
          <Badge variant="default">{cmp("eyebrow")}</Badge>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-5xl">
            {cmp("title")}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {cmp("subtitle")}
          </p>
        </div>

        <div className="mt-10">
          <CompetitorTable showLimits />
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <div className="rounded-lg border border-signal-emerald/30 bg-card p-6">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {isRu ? "Когда выбирать LIRCI" : "Choose LIRCI when"}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {chooseLirci.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-signal-emerald" />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {isRu
                ? "Когда лучше выбрать другой инструмент"
                : "Choose another tool when"}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {chooseOther.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <MinusCircle className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-border pt-8">
          <Button asChild size="lg">
            <Link href="/docs/getting-started">
              {isRu ? "Перейти к установке" : "Start with Getting Started"}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/docs/trust-and-limits">
              {isRu ? "Модель доверия и ограничения" : "Read Trust Model & Limits"}
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}
