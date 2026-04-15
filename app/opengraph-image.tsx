import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Cooked — Get Roasted by AI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "#fef08a",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "sans-serif",
          border: "12px solid black",
          position: "relative",
        }}
      >
        {/* Top red bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 160,
            background: "#ef4444",
            borderBottom: "8px solid black",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        />

        {/* Main content */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, zIndex: 1 }}>
          <div style={{ fontSize: 120 }}>🔥</div>
          <div
            style={{
              fontSize: 120,
              fontWeight: 900,
              color: "white",
              textShadow: "6px 6px 0px #000",
              letterSpacing: "-4px",
              textTransform: "uppercase",
              lineHeight: 1,
              marginTop: -20,
            }}
          >
            COOKED
          </div>
          <div
            style={{
              fontSize: 36,
              fontWeight: 700,
              color: "#1a1a1a",
              background: "white",
              border: "6px solid black",
              borderRadius: 20,
              padding: "12px 40px",
              marginTop: 8,
              boxShadow: "6px 6px 0px #000",
            }}
          >
            Submit your bio. Get destroyed. No mercy.
          </div>
        </div>

        {/* Bottom label */}
        <div
          style={{
            position: "absolute",
            bottom: 30,
            fontSize: 24,
            fontWeight: 800,
            color: "#6b7280",
            textTransform: "uppercase",
            letterSpacing: 4,
          }}
        >
          getcooked.app
        </div>
      </div>
    ),
    { ...size }
  );
}
