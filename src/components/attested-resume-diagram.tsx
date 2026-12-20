"use client";

import { CheckCircle2, ShieldCheck, KeyRound, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "./ui/badge";
import { CornerCrosshairs } from "./motion-primitives";

export function AttestedResumeDiagram() {
  const t = useTranslations("contrast");
  const checks = t.raw("checks") as string[];

  return (
    <div className="relative rounded-lg border border-border bg-card p-5 sm:p-6">
      <CornerCrosshairs />

      <div className="flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-primary">
            {t("eyebrow")}
          </p>
          <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t("title")}
          </h3>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[0.82fr_1.18fr]">
        {/* Left: Traditional caching */}
        <div className="flex flex-col justify-between rounded-md border border-border/90 bg-[#060708] p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                {t("traditionalTitle")}
              </span>
              <Badge variant="outline">{t("traditionalTag")}</Badge>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <div className="rounded border border-border bg-[#0C0E10] px-3.5 py-2.5 font-mono text-xs text-muted-foreground">
                {t("traditionalStep1")}
              </div>
              <div className="flex justify-center text-muted-foreground/60">
                <ArrowRight className="size-4 rotate-90" />
              </div>
              <div className="flex items-center gap-2 rounded border border-border bg-[#0C0E10] px-3.5 py-2.5 font-mono text-xs text-foreground/85">
                <KeyRound className="size-3.5 shrink-0 text-muted-foreground" />
                <span>{t("traditionalStep2")}</span>
              </div>
              <div className="flex justify-center text-muted-foreground/60">
                <ArrowRight className="size-4 rotate-90" />
              </div>
              <div className="rounded border border-border bg-[#0C0E10] px-3.5 py-2.5 font-mono text-xs text-muted-foreground">
                {t("traditionalStep3")}
              </div>
            </div>
          </div>

          <p className="mt-6 border-t border-border/80 pt-3 text-xs leading-relaxed text-muted-foreground">
            {t("traditionalNote")}
          </p>
        </div>

        {/* Right: LIRCI Attested Resume */}
        <div className="flex flex-col justify-between rounded-md border border-primary/35 bg-primary/[0.03] p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-primary">
                <ShieldCheck className="size-4" />
                {t("lirciTitle")}
              </span>
              <Badge variant="emerald">{t("lirciTag")}</Badge>
            </div>

            <div className="mt-5 space-y-3">
              <div className="rounded border border-border bg-[#060708] px-3.5 py-2.5 font-mono text-xs text-foreground">
                {t("lirciStep1")}
              </div>

              {/* 6 verification gates */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {checks.map((gate, i) => (
                  <div
                    key={gate}
                    className="flex items-center gap-2 rounded border border-primary/30 bg-[#060708] px-2.5 py-2 font-mono text-[11px] text-foreground/95"
                  >
                    <span className="text-[10px] text-primary/80">
                      0{i + 1}
                    </span>
                    <span className="truncate">{gate}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded border border-signal-emerald/40 bg-signal-emerald/[0.08] px-3.5 py-2.5 font-mono text-xs font-medium text-signal-emerald">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0" />
                  {t("lirciResult")}
                </span>
                <span className="text-[10px] uppercase tracking-[0.1em] opacity-90">
                  schema: 2
                </span>
              </div>
            </div>
          </div>

          <p className="mt-5 border-t border-primary/20 pt-3 text-xs leading-relaxed text-foreground/85">
            {t("lirciNote")}
          </p>
        </div>
      </div>
    </div>
  );
}
