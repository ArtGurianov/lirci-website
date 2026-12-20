"use client";

import * as React from "react";
import { motion, MotionConfig } from "motion/react";
import { cn } from "@/lib/utils";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Progressive-enhancement reveal wrapper:
 * Renders fully visible (opacity: 1) in static SSR HTML and when JS is disabled,
 * and applies subtle GPU-composited motion only on interactive client mount/scroll.
 */
export function RevealSection({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={false}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div initial={false} className={className}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={false}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CornerCrosshairs({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      <span className="absolute -left-[5px] -top-[5px] font-mono text-[10px] leading-none text-[#363C45] select-none">
        +
      </span>
      <span className="absolute -right-[5px] -top-[5px] font-mono text-[10px] leading-none text-[#363C45] select-none">
        +
      </span>
      <span className="absolute -bottom-[5px] -left-[5px] font-mono text-[10px] leading-none text-[#363C45] select-none">
        +
      </span>
      <span className="absolute -bottom-[5px] -right-[5px] font-mono text-[10px] leading-none text-[#363C45] select-none">
        +
      </span>
    </div>
  );
}
