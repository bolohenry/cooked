import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const APP_URL = "https://getcooked.app";

export const metadata: Metadata = {
  title: "Cooked 🔥 — Get Roasted by AI",
  description: "Submit your bio. Get absolutely destroyed by AI. No mercy, no survivors.",
  metadataBase: new URL(APP_URL),
  openGraph: {
    title: "Cooked 🔥 — Get Roasted by AI",
    description: "Submit your bio. Get absolutely destroyed by AI. No mercy, no survivors.",
    url: APP_URL,
    siteName: "Cooked",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Cooked — AI Roast Site",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cooked 🔥 — Get Roasted by AI",
    description: "Submit your bio. Get absolutely destroyed. No mercy.",
    images: ["/og-image.png"],
  },
  keywords: ["roast", "AI roast", "comedy", "roast me", "funny", "ai"],
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Cooked 🔥",
  },
  other: {
    "theme-color": "#ef4444",
    "mobile-web-app-capable": "yes",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
