"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calculator,
  Car,
  ExternalLink,
  MapPin,
  Newspaper,
  Search,
  X,
} from "lucide-react";
import { api, StationNewsLead } from "@/lib/api";

const CATEGORIES = [
  { id: "ALL", label: "Tất cả" },
  { id: "HA_TANG", label: "Hạ tầng sạc" },
  { id: "XE_MOI", label: "Xe điện mới" },
  { id: "PIN_CONG_NGHE", label: "Pin & Công nghệ" },
  { id: "CHINH_SACH", label: "Chính sách" },
];

const CATEGORY_LABELS: Record<string, string> = {
  HA_TANG: "Hạ tầng sạc",
  XE_MOI: "Xe điện mới",
  PIN_CONG_NGHE: "Pin & Công nghệ",
  CHINH_SACH: "Chính sách",
};

export default function NewsPage() {
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");
  const [articles, setArticles] = useState<StationNewsLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listNews({
        category: category !== "ALL" ? category : undefined,
        q: query.trim() || undefined,
      });
      setArticles(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể tải tin tức xe điện."
      );
    } finally {
      setLoading(false);
    }
  }, [category, query]);

  useEffect(() => {
    const t = setTimeout(loadNews, 150);
    return () => clearTimeout(t);
  }, [loadNews]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-24 md:pb-12">
      {/* Full-bleed Header */}
      <section className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold mb-2">
            <Newspaper className="w-3.5 h-3.5" />
            Tổng hợp tự động từ báo chí &amp; nguồn công khai
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
            Tin tức Xe điện &amp; Hạ tầng sạc
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            ChargeHub chỉ tổng hợp tiêu đề, phân loại và dẫn liên kết trực tiếp về bài viết gốc của cơ quan báo chí.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Filter Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tin tức theo hãng xe, địa phương, trạm sạc..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  aria-label="Xóa từ khóa"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    category === c.id
                      ? "bg-slate-900 dark:bg-emerald-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Feed */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 h-36 animate-pulse space-y-3"
                >
                  <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-6 w-full bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900 p-8 text-center space-y-3">
              <p className="text-rose-700 dark:text-rose-400 font-semibold">
                {error}
              </p>
              <button
                onClick={loadNews}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold"
              >
                Thử lại
              </button>
            </div>
          ) : articles.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
              <Newspaper className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                Chưa có tin tức phù hợp
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Thử chọn danh mục khác hoặc xóa từ khóa tìm kiếm.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {articles.map((item) => (
                <a
                  key={item.id}
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-400 p-5 shadow-xs transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold">
                        {CATEGORY_LABELS[item.category || "HA_TANG"] ||
                          "Hạ tầng sạc"}
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {item.publisher || "Báo điện tử"}
                      </span>
                      {item.publishedAt && (
                        <span className="text-slate-400">
                          · {item.publishedAt.slice(0, 16)}
                        </span>
                      )}
                    </div>

                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                      {item.title}
                    </h2>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    {item.detectedPlace ? (
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        {item.detectedPlace}
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Đọc bài gốc tại nguồn
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      Mở bài viết
                      <ExternalLink className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-20">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              Chuyên mục nhanh
            </h3>
            <div className="space-y-2 text-xs">
              <Link
                href="/stations"
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800 font-semibold"
              >
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Xem bản đồ 18.275+ trạm sạc</span>
              </Link>
              <Link
                href="/vehicles"
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800 font-semibold"
              >
                <Car className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>Tra cứu xe điện mới nhất</span>
              </Link>
              <Link
                href="/tools"
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800 font-semibold"
              >
                <Calculator className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Tính chi phí điện vs xăng</span>
              </Link>
            </div>
          </div>

          <div className="bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200/70 dark:border-emerald-900 p-5 space-y-2 text-xs text-emerald-950 dark:text-emerald-200">
            <div className="font-bold">Minh bạch bản quyền</div>
            <p className="leading-relaxed opacity-90">
              Hệ thống tự động quét RSS báo chí mỗi sáng, chỉ trích dẫn tiêu đề,
              địa danh và gắn liên kết trỏ thẳng về trang nguồn chính thức.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
