import { ImageResponse } from "next/og";
import { CIRCLE_COLORS } from "@/lib/circle-brand";
import { loadCirclePublication } from "@/lib/circle-publications";

export const alt = "A local circle of New Future Bank";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function CircleShareImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { publication } = await loadCirclePublication(slug);
  // The server never receives a draft fragment. Only approved branding belongs here.
  const brand = publication?.brand;
  const color = CIRCLE_COLORS[brand?.color || "cobalt"];
  return new ImageResponse(<div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: color.soft, color: color.ink, padding: "54px 64px", position: "relative" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
      <svg width="86" height="86" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="19" fill={color.ink} /><g stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        {(!brand || brand.mark === "doorstep") && <path d="m12 29 20-16 20 16M18 26v25h28V26M27 51V34h10v17" />}
        {brand?.mark === "bloom" && <path d="M32 49V29M32 39C17 40 14 29 14 25c12-1 18 5 18 14Zm0-9c0-13 7-18 17-17 0 11-5 17-17 17ZM21 50h23" />}
        {brand?.mark === "sunrise" && <path d="M12 43h40M19 42a13 13 0 0 1 26 0M32 12v7M12 25l5 4M52 25l-5 4M21 52h22" />}
      </g></svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}><div style={{ fontSize: 23, fontWeight: 700 }}>New Future Bank</div><div style={{ fontSize: 17, color: "#59637b" }}>{brand ? "A local circle. A wider community." : "Circle branding draft"}</div></div>
    </div>
    <div style={{ display: "flex", marginTop: 58, width: 960, fontSize: brand && brand.name.length > 40 ? 56 : 78, fontWeight: 700, lineHeight: 1.08, letterSpacing: -3 }}>{brand?.name || "Good things start with each other."}</div>
    <div style={{ display: "flex", marginTop: 26, width: 900, fontSize: 29, lineHeight: 1.5 }}>{brand?.area || "A circle identity shared for review."}</div>
    <div style={{ display: "flex", position: "absolute", bottom: 42, left: 64, right: 64, paddingTop: 22, borderTop: `2px solid ${color.ink}`, justifyContent: "space-between", alignItems: "center", fontSize: 18 }}><div>{brand ? "Every hour counts the same." : "A preview, before publication."}</div><div style={{ display: "flex", padding: "10px 18px", borderRadius: 24, color: "#121633", background: color.accent }}>Part of New Future Bank</div></div>
  </div>, { ...size, headers: { "Cache-Control": "no-store" } });
}
