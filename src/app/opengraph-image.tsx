import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "LIRCI — Local Isolated Resumable CI for Apple Silicon";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#08090A",
          color: "#F2EFE9",
          padding: "64px 72px",
          border: "1px solid #1E2227",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                backgroundColor: "#0E1012",
                border: "2px solid #2B3038",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#F5A524",
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              L
            </div>
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>
              LIRCI
            </span>
          </div>
          <div
            style={{
              display: "flex",
              gap: "12px",
              fontSize: 16,
              color: "#34D399",
              border: "1px solid rgba(52,211,153,0.35)",
              backgroundColor: "rgba(52,211,153,0.08)",
              padding: "8px 16px",
              borderRadius: 6,
            }}
          >
            v0.6.0 · APACHE-2.0
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: 66,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: "-0.035em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>AI writes faster.</span>
            <span style={{ color: "#F5A524" }}>CI should keep up.</span>
          </div>
          <div
            style={{
              fontSize: 24,
              color: "#9BA1A8",
              maxWidth: 920,
              lineHeight: 1.4,
            }}
          >
            Local, Isolated, Resumable CI for Apple Silicon. Run Linux VMs, PostgreSQL services, and AMD64 Docker builds with SHA-256 receipts and attested resume.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #1E2227",
            paddingTop: "24px",
            fontSize: 18,
            color: "#8C939C",
          }}
        >
          <span>lirci.artgurianov.com</span>
          <span style={{ color: "#F2EFE9" }}>github.com/ArtGurianov/lirci</span>
        </div>
      </div>
    ),
    size
  );
}
