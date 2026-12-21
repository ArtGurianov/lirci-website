"use client";

import * as React from "react";
import { Menu, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LIRCI_VERSION } from "@/lib/site";
import { LirciMark } from "./logo";
import { GitHubStars } from "./github-stars";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";

interface NavbarProps {
  initialStars: number | null;
}

export function Navbar({ initialStars }: NavbarProps) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  const navLinks = [
    { href: "/", label: t("overview"), match: (p: string) => p === "/" },
    {
      href: "/#simulator",
      label: t("architecture"),
      match: () => false,
    },
    {
      href: "/compare",
      label: t("compare"),
      match: (p: string) => p.startsWith("/compare"),
    },
    {
      href: "/guides",
      label: t("guides"),
      match: (p: string) => p.startsWith("/guides"),
    },
    {
      href: "/docs",
      label: t("docs"),
      match: (p: string) => p.startsWith("/docs"),
    },
    {
      href: "/changelog",
      label: t("changelog"),
      match: (p: string) => p.startsWith("/changelog"),
    },
  ];

  const otherLocale = locale === "en" ? "ru" : "en";

  return (
    <header className="sticky top-0 z-50 border-b border-border/90 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
          >
            <LirciMark className="size-7" />
            <span className="font-display text-base font-bold tracking-tight">
              LIRCI
            </span>
          </Link>
          <Link href="/changelog" className="hidden sm:inline-flex">
            <Badge variant="outline">v{LIRCI_VERSION}</Badge>
          </Link>
        </div>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-1 text-sm"
        >
          {navLinks.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center rounded-md border border-border bg-[#060708] p-0.5 font-mono text-[11px]"
            role="group"
            aria-label="Language"
          >
            <Link
              href={pathname}
              locale="en"
              className={cn(
                "rounded-sm px-2 py-1 transition-colors",
                locale === "en"
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              EN
            </Link>
            <Link
              href={pathname}
              locale="ru"
              className={cn(
                "rounded-sm px-2 py-1 transition-colors",
                locale === "ru"
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              RU
            </Link>
          </div>

          <GitHubStars
            initialStars={initialStars}
            label={t("starOnGithub")}
            variant="compact"
            className="hidden sm:inline-flex"
          />

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground md:hidden cursor-pointer"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-border bg-background px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <GitHubStars
              initialStars={initialStars}
              label={t("starOnGithub")}
              variant="compact"
            />
            <Link
              href={pathname}
              locale={otherLocale}
              onClick={() => setOpen(false)}
              className="font-mono text-xs text-muted-foreground hover:text-foreground"
            >
              {otherLocale.toUpperCase()}
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
