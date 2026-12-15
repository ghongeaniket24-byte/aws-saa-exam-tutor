import { ImageResponse } from "next/og";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    (<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#0b1220", color: "#ff9900", fontFamily: "sans-serif" }}>
      <div style={{ fontSize: 190, fontWeight: 800, lineHeight: 1 }}>SAA</div>
      <div style={{ fontSize: 110, fontWeight: 700, color: "#e8eefc", lineHeight: 1.1 }}>C03</div>
    </div>),
    { ...size }
  );
}
