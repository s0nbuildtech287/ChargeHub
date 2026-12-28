import type { Metadata } from "next";
import { Suspense } from "react";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/TopNav";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ChargeHub — Bản đồ trạm sạc & Sạc QR thông minh",
  description:
    "Tìm trạm sạc V-Green, điểm sạc quán xá/nhà trọ và thanh toán VietQR theo kWh thực tế.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.className}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <Suspense fallback={<div className="h-14 border-b border-slate-200 bg-white" />}>
          <TopNav />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
