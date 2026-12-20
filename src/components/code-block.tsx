"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

export function CodeBlock({
  label,
  snippet,
}: {
  label?: string;
  snippet: string;
}) {
  const [copied, setCopied] = React.useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="my-4 overflow-hidden rounded-md border border-border bg-[#060708]">
      <div className="flex items-center justify-between border-b border-border/80 bg-[#0B0D0F] px-3.5 py-2">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
          {label ?? "code"}
        </span>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="size-3 text-signal-emerald" />
              <span className="text-signal-emerald">Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#E5E2DC]">
        <code>{snippet}</code>
      </pre>
    </div>
  );
}
