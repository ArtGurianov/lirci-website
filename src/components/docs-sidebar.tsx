"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { DOC_PAGES } from "@/data/docs";
import { LIRCI_VERSION } from "@/lib/site";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";

export function DocsSidebar() {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const t = useTranslations("docs");

  return (
    <aside className="w-full shrink-0 lg:w-64">
      <div className="sticky top-20 space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <Link
            href="/docs"
            className="font-mono text-xs uppercase tracking-[0.12em] text-foreground hover:text-primary transition-colors"
          >
            {t("sidebarTitle")}
          </Link>
          <Badge variant="outline">v{LIRCI_VERSION}</Badge>
        </div>

        <nav aria-label="Documentation" className="space-y-1">
          <Link
            href="/docs"
            className={cn(
              "block rounded-md px-3 py-2 text-xs font-medium transition-colors",
              pathname === "/docs"
                ? "bg-secondary text-foreground shadow-[inset_2px_0_0_#f5a524]"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            )}
          >
            {t("allDocs")}
          </Link>

          {DOC_PAGES.map((page) => {
            const href = `/docs/${page.slug}`;
            const active = pathname === href;
            return (
              <Link
                key={page.slug}
                href={href}
                className={cn(
                  "block rounded-md px-3 py-2 transition-colors",
                  active
                    ? "bg-secondary text-foreground shadow-[inset_2px_0_0_#f5a524]"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                )}
              >
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground/80">
                  {String(page.order).padStart(2, "0")} · {page.category[locale]}
                </span>
                <span className="mt-0.5 block text-[13px] font-medium leading-snug">
                  {page.title[locale]}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
