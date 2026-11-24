import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Inter, Shippori_Mincho } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { RequestTime } from "@/components/request-time";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const display = Shippori_Mincho({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "IELTS 6 → 8", template: "%s · IELTS 6 → 8" },
  description: "A private, structured six-month IELTS Academic programme.",
  applicationName: "IELTS 6 → 8",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "IELTS 6 → 8", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0c0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full">
        {/* Every page is per-user (auth and learner data), so render at request time. */}
        <Suspense fallback={null}>
          <RequestTime>{children}</RequestTime>
        </Suspense>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
