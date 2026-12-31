import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { TopNav } from "@/components/TopNav";
import { SiteFooter } from "@/components/SiteFooter";
import { ChatbotPopup } from "@/components/ChatbotPopup";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#059669" },
    { media: "(prefers-color-scheme: dark)", color: "#090d16" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "ChargeHub — Bản đồ Trạm sạc & Hệ sinh thái Xe điện Việt Nam",
    template: "%s | ChargeHub",
  },
  description:
    "Tra cứu 18.275+ trạm sạc xe điện toàn quốc, thông số ô tô & xe máy điện Việt Nam, so sánh xe và ước tính chi phí sạc thực tế.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "ChargeHub — Bản đồ Trạm sạc & Hệ sinh thái Xe điện Việt Nam",
    description:
      "Tra cứu trạm sạc xe điện toàn quốc, thông số xe điện và công cụ tính chi phí minh bạch.",
    type: "website",
    locale: "vi_VN",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "ChargeHub" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ChargeHub — Bản đồ Trạm sạc & Xe điện Việt Nam",
    images: ["/og-image.png"],
  },
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('chargehub_theme');
    var dark = t === 'dark' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.className} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] antialiased">
        <ThemeProvider>
          <AuthProvider>
            <Suspense
              fallback={
                <div className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950" />
              }
            >
              <TopNav />
            </Suspense>
            <div className="flex-1">{children}</div>
            <Suspense fallback={null}>
              <SiteFooter />
            </Suspense>
            <ChatbotPopup />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
