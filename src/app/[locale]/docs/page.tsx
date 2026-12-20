import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { DOC_PAGES } from "@/data/docs";
import { CopyCommand } from "@/components/copy-command";
import { Badge } from "@/components/ui/badge";
import {
  buildPageMetadata,
  HOMEBREW_INSTALL_SNIPPET,
  LIRCI_VERSION,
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
    path: "/docs",
    title: t("docsTitle"),
    description: t("docsDescription"),
  });
}

export default async function DocsIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const typedLocale = locale as AppLocale;
  const isRu = typedLocale === "ru";

  return (
    <div className="space-y-10">
      <div>
        <div className="flex items-center gap-2">
          <Badge variant="default">DOCUMENTATION</Badge>
          <Badge variant="emerald">v{LIRCI_VERSION}</Badge>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
          {isRu ? "Документация LIRCI" : "LIRCI Documentation"}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
          {isRu
            ? "Пошаговый путь от установки на Apple Silicon и первого прогона до управляемого resume, интеграции репозитория, Attested Resume и Advisory-публикации."
            : "Step-by-step path from Apple Silicon installation and your first workflow run to controlled failure recovery, repository integration, Attested Resume, and Advisory publishing."}
        </p>

        <div className="mt-6 max-w-xl">
          <CopyCommand
            label="HOMEBREW QUICK INSTALL"
            command={HOMEBREW_INSTALL_SNIPPET}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {DOC_PAGES.map((page) => (
          <Link
            key={page.slug}
            href={`/docs/${page.slug}`}
            className="group flex flex-col justify-between rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/50"
          >
            <div>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-primary">
                {String(page.order).padStart(2, "0")} · {page.category[typedLocale]}
              </span>
              <h2 className="mt-2 font-display text-base font-semibold tracking-tight text-foreground group-hover:text-primary transition-colors">
                {page.title[typedLocale]}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {page.description[typedLocale]}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground group-hover:text-foreground">
              {isRu ? "Открыть раздел" : "Read guide"}
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
