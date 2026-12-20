"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GITHUB_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

interface GitHubStarsProps {
  initialStars: number | null;
  label: string;
  variant?: "compact" | "prominent" | "secondary";
  className?: string;
}

export function GitHubStars({
  initialStars,
  label,
  variant = "compact",
  className,
}: GitHubStarsProps) {
  const [stars, setStars] = React.useState<number | null>(initialStars);

  React.useEffect(() => {
    let active = true;
    fetch("/api/stars")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stars?: number | null } | null) => {
        if (active && typeof data?.stars === "number") {
          setStars(data.stars);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const formatted =
    stars !== null ? new Intl.NumberFormat("en-US").format(stars) : null;

  if (variant === "prominent") {
    return (
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "group inline-flex h-11 items-center overflow-hidden rounded-md border border-primary/50 bg-primary text-primary-foreground font-semibold text-sm transition-all duration-150 hover:bg-[#ffba42] active:scale-[0.99]",
          className
        )}
      >
        <span className="inline-flex items-center gap-2 px-4 py-2">
          <Star className="size-4 fill-current transition-transform duration-200 group-hover:scale-110" />
          <span>{label}</span>
        </span>
        {formatted !== null ? (
          <span className="inline-flex h-full items-center border-l border-black/15 bg-black/10 px-3 font-mono text-xs font-semibold tabular-nums">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={formatted}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.2 }}
              >
                {formatted}
              </motion.span>
            </AnimatePresence>
          </span>
        ) : null}
      </a>
    );
  }

  if (variant === "secondary") {
    return (
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "group inline-flex h-11 items-center overflow-hidden rounded-md border border-border bg-secondary text-secondary-foreground font-medium text-sm transition-all duration-150 hover:border-primary/50 hover:bg-[#1a1e23]",
          className
        )}
      >
        <span className="inline-flex items-center gap-2 px-4 py-2">
          <Star className="size-4 text-primary transition-transform duration-200 group-hover:scale-110 group-hover:fill-primary" />
          <span>{label}</span>
        </span>
        {formatted !== null ? (
          <span className="inline-flex h-full items-center border-l border-border bg-[#060708] px-3 font-mono text-xs font-semibold text-primary tabular-nums">
            {formatted}
          </span>
        ) : null}
      </a>
    );
  }

  return (
    <a
      href={GITHUB_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group inline-flex h-8 items-center overflow-hidden rounded-md border border-border bg-secondary/80 text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-secondary",
        className
      )}
    >
      <span className="inline-flex items-center gap-1.5 px-2.5">
        <Star className="size-3.5 text-primary transition-transform duration-200 group-hover:scale-110 group-hover:fill-primary" />
        <span className="font-medium">{label}</span>
      </span>
      {formatted !== null ? (
        <span className="inline-flex h-full items-center border-l border-border bg-[#060708] px-2 font-mono text-[11px] text-primary tabular-nums">
          {formatted}
        </span>
      ) : null}
    </a>
  );
}
