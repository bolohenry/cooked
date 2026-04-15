import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cooked 🔥 — Get Roasted by AI",
    short_name: "Cooked",
    description: "Submit your bio. Get absolutely destroyed by AI. No mercy.",
    start_url: "/",
    display: "standalone",
    background_color: "#fef08a",
    theme_color: "#ef4444",
    orientation: "portrait",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
