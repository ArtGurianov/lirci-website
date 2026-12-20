"use client";

import * as React from "react";
import { motion } from "motion/react";
import { ArrowUpRight, AlertTriangle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import {
  COMPETITORS,
  COMPARISON_VERIFIED_DATE,
  type CompetitorCategory,
} from "@/data/competitors";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";

type FilterValue = "all" | CompetitorCategory;

export function CompetitorTable({ showLimits = true }: { showLimits?: boolean }) {
  const t = useTranslations("comparison");
  const locale = useLocale() as AppLocale;
  const [filter, setFilter] = React.useState<FilterValue>("all");

  const rows = React.useMemo(() => {
    if (filter === "all") return COMPETITORS;
    return COMPETITORS.filter((r) => r.highlight || r.category === filter);
  }, [filter]);

  const filters: { id: FilterValue; label: string }[] = [
    { id: "all", label: t("filterAll") },
    { id: "local", label: t("filterLocal") },
    { id: "engine", label: t("filterEngine") },
    { id: "cloud", label: t("filterCloud") },
  ];

  const limits = [
    { title: t("limit1Title"), body: t("limit1Body") },
    { title: t("limit2Title"), body: t("limit2Body") },
    { title: t("limit3Title"), body: t("limit3Body") },
    { title: t("limit4Title"), body: t("limit4Body") },
  ];

  return (
    <div className="space-y-6">
      {/* Category filter bar + verification date */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {filters.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  "relative rounded-md border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer",
                  active
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:border-[#2e343d] hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          {COMPARISON_VERIFIED_DATE[locale]}
        </span>
      </div>

      {/* Comparison Matrix */}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-[#060708] font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="px-4 py-3.5 font-medium">{t("colTool")}</th>
                <th className="px-4 py-3.5 font-medium">{t("colStatus")}</th>
                <th className="px-4 py-3.5 font-medium">{t("colCost")}</th>
                <th className="px-4 py-3.5 font-medium">{t("colIsolation")}</th>
                <th className="px-4 py-3.5 font-medium">{t("colWorkflow")}</th>
                <th className="px-4 py-3.5 font-medium">{t("colResume")}</th>
                <th className="px-4 py-3.5 font-medium">{t("colTradeoff")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {rows.map((row) => (
                <motion.tr
                  key={row.id}
                  layout
                  initial={false}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    "align-top transition-colors",
                    row.highlight
                      ? "bg-primary/[0.045] hover:bg-primary/[0.065]"
                      : "hover:bg-white/[0.018]"
                  )}
                >
                  <td
                    className={cn(
                      "px-4 py-4 font-display text-sm font-semibold whitespace-nowrap",
                      row.highlight && "border-l-2 border-l-primary"
                    )}
                  >
                    <a
                      href={row.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-foreground hover:text-primary transition-colors"
                    >
                      <span>{row.name}</span>
                      <ArrowUpRight className="size-3 text-muted-foreground" />
                    </a>
                    <a
                      href={row.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block font-mono text-[10px] font-normal text-muted-foreground hover:text-primary transition-colors"
                    >
                      {row.sourceLabel} ↗
                    </a>
                  </td>
                  <td className="px-4 py-4">
                    <Badge
                      variant={
                        row.statusTone === "active"
                          ? row.highlight
                            ? "emerald"
                            : "secondary"
                          : row.statusTone === "warning"
                            ? "default"
                            : "crimson"
                      }
                      className="whitespace-normal normal-case tracking-normal font-mono text-[10.5px]"
                    >
                      {row.status[locale]}
                    </Badge>
                  </td>
                  <td className="px-4 py-4 leading-relaxed text-foreground/90">
                    {row.pricing[locale]}
                  </td>
                  <td className="px-4 py-4 leading-relaxed text-muted-foreground">
                    {row.isolation[locale]}
                  </td>
                  <td className="px-4 py-4 leading-relaxed text-muted-foreground">
                    {row.workflow[locale]}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-4 leading-relaxed",
                      row.highlight
                        ? "text-foreground font-medium"
                        : "text-muted-foreground"
                    )}
                  >
                    {row.resumability[locale]}
                  </td>
                  <td className="px-4 py-4 leading-relaxed text-muted-foreground">
                    {row.honestStrength[locale]}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Explicit Boundaries / Honesty Card */}
      {showLimits ? (
        <div className="rounded-lg border border-border bg-[#0B0C0E] p-5 sm:p-6">
          <div className="flex flex-col gap-1 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-primary" />
              <h3 className="font-display text-base font-semibold text-foreground">
                {t("limitsTitle")}
              </h3>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("limitsSubtitle")}
            </p>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {limits.map((lim) => (
              <div
                key={lim.title}
                className="rounded-md border border-border/80 bg-[#070809] p-4"
              >
                <p className="font-mono text-xs font-medium text-foreground">
                  {lim.title}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {lim.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
