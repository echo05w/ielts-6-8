import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Bebas_Neue, Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { RequestTime } from "@/components/request-time";
import { THEME_INIT } from "@/components/theme-toggle";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const condensed = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-condensed",
  display: "swap",
});

const display = Playfair_Display({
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
  themeColor: "#0a0f1c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${display.variable} ${condensed.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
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
