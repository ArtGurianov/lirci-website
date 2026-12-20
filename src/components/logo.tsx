import { cn } from "@/lib/utils";

export function LirciMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("size-7 shrink-0", className)}
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="5"
        fill="#0E1012"
        stroke="#2B3038"
        strokeWidth="1.25"
      />
      {/* Isolated DAG graph inside hardware frame */}
      <path
        d="M8.5 9.5H13.5M13.5 9.5L19.5 14M8.5 18.5H13.5M13.5 18.5L19.5 14"
        stroke="#636B75"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Verified / reused upstream nodes */}
      <circle cx="8" cy="9.5" r="2.2" fill="#34D399" />
      <circle cx="8" cy="18.5" r="2.2" fill="#34D399" />
      {/* Active resumed seal node */}
      <circle cx="19.5" cy="14" r="2.6" fill="#F5A524" />
      <circle cx="19.5" cy="14" r="4.6" stroke="#F5A524" strokeOpacity="0.28" strokeWidth="1" />
    </svg>
  );
}
