"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CheckCircle2,
  RotateCcw,
  XCircle,
  Lock,
  ShieldCheck,
  Database,
  PackageCheck,
  Info,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import { Badge } from "./ui/badge";
import { CornerCrosshairs } from "./motion-primitives";
import { cn } from "@/lib/utils";

type Phase = "fresh" | "fault" | "resume";
type JobState = "pass" | "reused" | "fail" | "blocked";

interface SimJob {
  id: string;
  label: string;
  group: "pg" | "core" | "pkg";
  reusable: boolean;
  faultTarget?: boolean;
}

const SIM_JOBS: SimJob[] = [
  { id: "pg-01", label: "pg:constraints", group: "pg", reusable: true },
  { id: "pg-02", label: "pg:session-boot", group: "pg", reusable: true },
  { id: "pg-03", label: "pg:provider-exec", group: "pg", reusable: true },
  { id: "pg-04", label: "pg:dest-auth", group: "pg", reusable: true },
  { id: "pg-05", label: "pg:commerce-v7", group: "pg", reusable: true },
  { id: "pg-06", label: "pg:structural-neg", group: "pg", reusable: true },
  { id: "pg-07", label: "pg:evidence-ingest", group: "pg", reusable: true },
  { id: "pg-08", label: "pg:role-separation", group: "pg", reusable: true },
  { id: "pg-09", label: "pg:recurring-auth", group: "pg", reusable: true },
  { id: "pg-10", label: "pg:domain-verify", group: "pg", reusable: true },
  { id: "pg-11", label: "pg:coupons", group: "pg", reusable: true },
  { id: "pg-12", label: "pg:fact-accept", group: "pg", reusable: true },
  { id: "pg-13", label: "pg:redirect-issue", group: "pg", reusable: true },
  {
    id: "pg-14",
    label: "pg:billing-conc",
    group: "pg",
    reusable: true,
    faultTarget: true,
  },
  { id: "c-01", label: "workflow-lint", group: "core", reusable: false },
  { id: "c-02", label: "doc-contracts", group: "core", reusable: false },
  { id: "c-03", label: "contract-proof", group: "core", reusable: false },
  { id: "c-04", label: "pg-contract", group: "core", reusable: false },
  { id: "c-05", label: "migration-schema", group: "core", reusable: false },
  { id: "c-06", label: "workspace-checks", group: "core", reusable: false },
  { id: "c-07", label: "openapi-redocly", group: "core", reusable: false },
  { id: "c-08", label: "dbml-parity", group: "core", reusable: false },
  { id: "c-09", label: "consumer-v1", group: "core", reusable: false },
  { id: "c-10", label: "consumer-v2", group: "core", reusable: false },
  {
    id: "pkg-01",
    label: "release-candidate-artifact",
    group: "pkg",
    reusable: false,
  },
];

function stateFor(job: SimJob, phase: Phase): JobState {
  if (phase === "fresh") return "pass";
  if (phase === "fault") {
    if (job.faultTarget) return "fail";
    if (job.group === "pkg") return "blocked";
    return "pass";
  }
  if (job.group === "pg" && !job.faultTarget) return "reused";
  return "pass";
}

const PHASE_TELEMETRY: Record<
  Phase,
  {
    reused: number;
    executed: number;
    exitCode: number;
    wall: string;
    attempt: string;
    receiptSha: string;
    parentSha: string | null;
    mode: "fresh" | "resume";
    decision: "eligible" | "refused";
    failedJobs: string[];
    executedPreview: string[];
    reusedPreview: string[];
  }
> = {
  fresh: {
    reused: 0,
    executed: 25,
    exitCode: 0,
    wall: "19m 54s",
    attempt: "9a4f...c812",
    receiptSha: "9f3c7a1e...4b20d8a1",
    parentSha: null,
    mode: "fresh",
    decision: "eligible",
    failedJobs: [],
    executedPreview: ["workflow-lint", "pg:constraints", "... (25 total)"],
    reusedPreview: [],
  },
  fault: {
    reused: 0,
    executed: 24,
    exitCode: 1,
    wall: "17m 03s",
    attempt: "4b10...e73d",
    receiptSha: "d8e087ab...02a1b21",
    parentSha: null,
    mode: "fresh",
    decision: "refused",
    failedJobs: ["pg:billing-conc", "release-candidate-artifact"],
    executedPreview: ["workflow-lint", "pg:constraints", "... (24 ran)"],
    reusedPreview: [],
  },
  resume: {
    reused: 13,
    executed: 12,
    exitCode: 0,
    wall: "12m 13s",
    attempt: "7c2e...91fa",
    receiptSha: "55a1d1cc...2b75ac",
    parentSha: "d8e087ab...02a1b21",
    mode: "resume",
    decision: "eligible",
    failedJobs: [],
    executedPreview: [
      "pg:billing-conc",
      "release-candidate-artifact",
      "... (12 total)",
    ],
    reusedPreview: ["pg:constraints", "pg:session-boot", "... (13 total)"],
  },
};

export function DagSimulator() {
  const t = useTranslations("simulator");
  const [phase, setPhase] = React.useState<Phase>("resume");

  const stats = PHASE_TELEMETRY[phase];
  const pgJobs = SIM_JOBS.filter((j) => j.group === "pg");
  const coreJobs = SIM_JOBS.filter((j) => j.group === "core");
  const pkgJob = SIM_JOBS.find((j) => j.group === "pkg")!;

  const note =
    phase === "fresh"
      ? t("noteFresh")
      : phase === "fault"
        ? t("noteFault")
        : t("noteResume");

  const decisionJson = JSON.stringify(
    {
      schema: 2,
      decision: stats.decision,
      failed_jobs: stats.failedJobs,
      receipt_sha256: stats.receiptSha,
      provenance: {
        mode: stats.mode,
        attempt: stats.attempt,
        parent_receipt_sha256: stats.parentSha,
        executed: stats.executedPreview,
        reused: stats.reusedPreview,
      },
    },
    null,
    2
  );

  return (
    <div className="relative rounded-lg border border-border bg-card p-4 sm:p-6">
      <CornerCrosshairs />

      {/* Explicit methodology banner */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/80 bg-[#070809] px-3.5 py-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-2 font-mono">
          <Info className="size-3.5 shrink-0 text-primary" />
          {t("methodologyBadge")}
        </span>
        <span className="font-mono text-[10.5px] text-primary">
          {t("reuseShareLabel")}
        </span>
      </div>

      {/* Top controls */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={phase}
          onValueChange={(v) => setPhase(v as Phase)}
          className="w-full lg:w-auto"
        >
          <TabsList className="w-full flex-wrap justify-start lg:w-auto">
            <TabsTrigger value="fresh">{t("tabFresh")}</TabsTrigger>
            <TabsTrigger value="fault">{t("tabFault")}</TabsTrigger>
            <TabsTrigger value="resume">{t("tabResume")}</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-signal-emerald" />
            {t("legendPass")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" />
            {t("legendReused")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-signal-crimson" />
            {t("legendFail")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#4B525C]" />
            {t("legendBlocked")}
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-md border border-border bg-[#060708] p-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {t("metricReused")}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-primary">
            {stats.reused}
            <span className="text-sm text-muted-foreground">/25</span>
          </p>
        </div>
        <div className="rounded-md border border-border bg-[#060708] p-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {t("metricExecuted")}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {stats.executed}
            <span className="text-sm text-muted-foreground">/25</span>
          </p>
        </div>
        <div className="rounded-md border border-border bg-[#060708] p-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {t("metricExit")}
          </p>
          <p
            className={cn(
              "mt-1 font-mono text-2xl font-semibold tabular-nums",
              stats.exitCode === 0
                ? "text-signal-emerald"
                : "text-signal-crimson"
            )}
          >
            {stats.exitCode}
          </p>
        </div>
        <div className="rounded-md border border-border bg-[#060708] p-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {t("metricWall")}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {stats.wall}
          </p>
        </div>
      </div>

      {/* Main DAG + Decision Contract Panel */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.45fr_1fr]">
        <div className="space-y-4 rounded-md border border-border bg-[#060708] p-4">
          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
                <Database className="size-3.5 text-primary" />
                postgres-fixture-isolation (14 matrix jobs · allowlisted)
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                ARM64 PG 16
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
              {pgJobs.map((job, idx) => {
                const st = stateFor(job, phase);
                return (
                  <motion.div
                    key={job.id}
                    layout
                    initial={false}
                    animate={{
                      borderColor:
                        st === "reused"
                          ? "rgba(245, 165, 36, 0.45)"
                          : st === "fail"
                            ? "rgba(248, 113, 113, 0.6)"
                            : "rgba(52, 211, 153, 0.3)",
                      backgroundColor:
                        st === "reused"
                          ? "rgba(245, 165, 36, 0.08)"
                          : st === "fail"
                            ? "rgba(248, 113, 113, 0.1)"
                            : "rgba(52, 211, 153, 0.05)",
                    }}
                    transition={{ duration: 0.25, delay: idx * 0.01 }}
                    className="flex items-center justify-between gap-1.5 rounded border px-2 py-1.5 font-mono text-[11px]"
                  >
                    <span className="truncate text-foreground/90">
                      {job.label}
                    </span>
                    {st === "reused" ? (
                      <RotateCcw className="size-3 shrink-0 text-primary" />
                    ) : st === "fail" ? (
                      <XCircle className="size-3 shrink-0 text-signal-crimson" />
                    ) : (
                      <CheckCircle2 className="size-3 shrink-0 text-signal-emerald" />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-border/70 pt-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
                <ShieldCheck className="size-3.5 text-signal-emerald" />
                core proof & schema gates (10 jobs · fresh execution)
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {coreJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between gap-1 rounded border border-signal-emerald/25 bg-signal-emerald/[0.04] px-2 py-1.5 font-mono text-[10px]"
                >
                  <span className="truncate text-foreground/85">
                    {job.label}
                  </span>
                  <CheckCircle2 className="size-3 shrink-0 text-signal-emerald" />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-border/70 pt-3.5">
            {(() => {
              const st = stateFor(pkgJob, phase);
              return (
                <motion.div
                  layout
                  initial={false}
                  animate={{
                    borderColor:
                      st === "blocked"
                        ? "rgba(75, 82, 92, 0.7)"
                        : "rgba(52, 211, 153, 0.45)",
                    backgroundColor:
                      st === "blocked"
                        ? "rgba(255, 255, 255, 0.02)"
                        : "rgba(52, 211, 153, 0.07)",
                  }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2.5 font-mono text-xs"
                >
                  <span className="inline-flex items-center gap-2 text-foreground">
                    <PackageCheck
                      className={cn(
                        "size-4",
                        st === "blocked"
                          ? "text-muted-foreground"
                          : "text-signal-emerald"
                      )}
                    />
                    <span>{pkgJob.label}</span>
                    <span className="text-[10px] text-muted-foreground">
                      (needs: 24 jobs)
                    </span>
                  </span>
                  {st === "blocked" ? (
                    <Badge variant="outline" className="gap-1">
                      <Lock className="size-3" />
                      BLOCKED
                    </Badge>
                  ) : (
                    <Badge variant="emerald">SEALED · 301 FILES</Badge>
                  )}
                </motion.div>
              );
            })()}
          </div>
        </div>

        {/* Real attest verify decision contract panel */}
        <div className="flex flex-col justify-between rounded-md border border-border bg-[#060708] p-4">
          <div>
            <div className="mb-3 flex items-center justify-between border-b border-border/80 pb-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                {t("ledgerTitle")}
              </span>
              <Badge
                variant={stats.decision === "eligible" ? "emerald" : "crimson"}
              >
                {stats.decision}
              </Badge>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.pre
                key={phase}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#C9CDD3]"
              >
                <code>{decisionJson}</code>
              </motion.pre>
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={phase}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mt-4 border-t border-border/80 pt-3 text-xs leading-relaxed text-muted-foreground"
            >
              {note}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
