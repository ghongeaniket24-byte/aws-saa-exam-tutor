import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function AppleIcon() {
  return new ImageResponse(
    (<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#0b1220", color: "#ff9900", fontFamily: "sans-serif" }}>
      <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1 }}>SAA</div>
      <div style={{ fontSize: 40, fontWeight: 700, color: "#e8eefc", lineHeight: 1.1 }}>C03</div>
    </div>),
    { ...size }
  );
}
