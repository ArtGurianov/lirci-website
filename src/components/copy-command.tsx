"use client";

import * as React from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";

interface CopyCommandProps {
  command: string;
  label?: string;
  copyLabel?: string;
  copiedLabel?: string;
  className?: string;
}

export function CopyCommand({
  command,
  label,
  copyLabel = "Copy",
  copiedLabel = "Copied",
  className,
}: CopyCommandProps) {
  const [copied, setCopied] = React.useState(false);
  const lines = command.split("\n");

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-md border border-border bg-[#060708]",
        className
      )}
    >
      {label ? (
        <div className="flex items-center justify-between border-b border-border/80 bg-[#0B0D0F] px-3.5 py-2">
          <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            <Terminal className="size-3 text-primary" />
            {label}
          </span>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="size-3 text-signal-emerald" />
                <span className="text-signal-emerald">{copiedLabel}</span>
              </>
            ) : (
              <>
                <Copy className="size-3" />
                <span>{copyLabel}</span>
              </>
            )}
          </button>
        </div>
      ) : null}
      <div className="flex items-start justify-between gap-3 px-3.5 py-3">
        <pre className="overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed text-[#E5E2DC]">
          <code>
            {lines.map((line, i) => (
              <span key={line} className="block">
                <span className="select-none text-primary/70">$ </span>
                {line}
                {i < lines.length - 1 ? "\n" : ""}
              </span>
            ))}
          </code>
        </pre>
        {!label ? (
          <button
            type="button"
            onClick={onCopy}
            aria-label={copyLabel}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded border border-border bg-secondary/70 text-muted-foreground transition-colors hover:border-[#323842] hover:text-foreground cursor-pointer"
          >
            {copied ? (
              <Check className="size-3.5 text-signal-emerald" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
