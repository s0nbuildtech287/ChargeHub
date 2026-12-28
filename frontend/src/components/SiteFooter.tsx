"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./BrandLogo";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/stations")) {
    return null;
  }

  return (
    <footer className="w-full border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 pb-20 md:pb-8">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <Link href="/" className="inline-block">
              <BrandLogo variant="full" size="sm" />
            </Link>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Nền tảng tra cứu trạm sạc xe điện toàn quốc, thông số xe điện và công cụ tính toán chi phí minh bạch tại Việt Nam.
            </p>
          </div>

          <nav
            aria-label="Liên kết chân trang"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              Khám phá
            </Link>
            <Link href="/stations" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              Trạm sạc
            </Link>
            <Link href="/vehicles" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              Xe điện
            </Link>
            <Link href="/compare" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              So sánh xe
            </Link>
            <Link href="/news" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              Tin tức
            </Link>
            <Link href="/tools" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              Công cụ
            </Link>
            <Link href="/host" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              Đối tác
            </Link>
          </nav>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-500">
          <span>© {new Date().getFullYear()} ChargeHub Vietnam.</span>
          <span>
            Nguồn dữ liệu: OpenStreetMap · Google Maps · OpenEV Data · Công bố chính hãng.
          </span>
        </div>
      </div>
    </footer>
  );
}
