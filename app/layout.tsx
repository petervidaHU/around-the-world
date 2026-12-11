import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SiteSidebar } from "@/components/site-sidebar";
import { APP_NAME } from "@/lib/nav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // LEARN: base for turning relative metadata URLs (like the Open Graph image) into
  // absolute ones, which crawlers require. Set SITE_URL in production.
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: {
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description: "An interactive map and travel history tracker for personal use.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        <div className="flex flex-1">
          {/* usePathname() is unknown while prerendering /trip/[...slug] */}
          <Suspense fallback={<div className="w-56 shrink-0 border-r border-black/10 dark:border-white/10" />}>
            <SiteSidebar />
          </Suspense>
          <main className="flex-1 min-w-0 p-6">{children}</main>
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
