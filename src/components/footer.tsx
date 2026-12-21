import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LirciMark } from "./logo";
import { GITHUB_URL, LIRCI_VERSION } from "@/lib/site";

export async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");

  return (
    <footer className="border-t border-border bg-[#060708]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <LirciMark className="size-6" />
              <span className="font-display text-sm font-bold tracking-tight text-foreground">
                LIRCI
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">
                v{LIRCI_VERSION}
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("tagline")}
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              {t("colProduct")}
            </p>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <Link href="/" className="hover:text-foreground transition-colors">
                  {nav("overview")}
                </Link>
              </li>
              <li>
                <Link
                  href="/compare"
                  className="hover:text-foreground transition-colors"
                >
                  {nav("compare")}
                </Link>
              </li>
              <li>
                <Link
                  href="/compare/lirci-vs-act"
                  className="hover:text-foreground transition-colors"
                >
                  LIRCI vs nektos/act
                </Link>
              </li>
              <li>
                <Link
                  href="/compare/lirci-vs-github-actions"
                  className="hover:text-foreground transition-colors"
                >
                  LIRCI vs GitHub Actions
                </Link>
              </li>
              <li>
                <Link
                  href="/compare/lirci-vs-dagger"
                  className="hover:text-foreground transition-colors"
                >
                  LIRCI vs Dagger
                </Link>
              </li>
              <li>
                <Link
                  href="/changelog"
                  className="hover:text-foreground transition-colors"
                >
                  {nav("changelog")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              {t("colDocs")}
            </p>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <Link
                  href="/guides"
                  className="hover:text-foreground transition-colors"
                >
                  {nav("guides")}
                </Link>
              </li>
              <li>
                <Link
                  href="/guides/resume-postgresql-ci-shards"
                  className="hover:text-foreground transition-colors"
                >
                  PostgreSQL Shard Resume
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/getting-started"
                  className="hover:text-foreground transition-colors"
                >
                  Getting Started
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/workflows"
                  className="hover:text-foreground transition-colors"
                >
                  Workflows &amp; --job
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/attested-resume"
                  className="hover:text-foreground transition-colors"
                >
                  Attested Resume
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/mcp-server"
                  className="hover:text-foreground transition-colors"
                >
                  MCP Server
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/trust-and-limits"
                  className="hover:text-foreground transition-colors"
                >
                  Trust Model
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              {t("colResources")}
            </p>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors"
                >
                  GitHub · ArtGurianov/lirci
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/ArtGurianov/homebrew-tap"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors"
                >
                  Homebrew Tap
                </a>
              </li>
              <li>
                <a
                  href="/llms.txt"
                  className="font-mono hover:text-primary transition-colors"
                >
                  {t("llmsLink")}
                </a>
              </li>
              <li>
                <a
                  href="/llms-full.txt"
                  className="font-mono hover:text-primary transition-colors"
                >
                  llms-full.txt
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border/80 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>{t("copyright")}</p>
          <p className="font-mono text-[11px]">lirci.artgurianov.com</p>
        </div>
      </div>
    </footer>
  );
}
