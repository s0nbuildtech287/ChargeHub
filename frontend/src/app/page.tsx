"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Car,
  Calculator,
  Newspaper,
  Search,
  Zap,
  ExternalLink,
  Scale,
} from "lucide-react";
import {
  api,
  EvModel,
  formatTrieu,
  StationNewsLead,
  StationStats,
} from "@/lib/api";

export default function HomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState<StationStats | null>(null);
  const [featuredVehicles, setFeaturedVehicles] = useState<EvModel[]>([]);
  const [latestNews, setLatestNews] = useState<StationNewsLead[]>([]);

  useEffect(() => {
    api.getStationStats().then(setStats).catch(() => {});
    api
      .listVehicles()
      .then((v) => setFeaturedVehicles(v.slice(0, 6)))
      .catch(() => {});
    api
      .listNews()
      .then((n) => setLatestNews(n.slice(0, 4)))
      .catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      router.push("/stations");
      return;
    }
    const lower = q.toLowerCase();
    if (
      lower.includes("vf") ||
      lower.includes("byd") ||
      lower.includes("dat bike") ||
      lower.includes("quantum") ||
      lower.includes("evo") ||
      lower.includes("feliz")
    ) {
      router.push(`/vehicles?q=${encodeURIComponent(q)}`);
    } else {
      router.push(`/stations?q=${encodeURIComponent(q)}`);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 pb-20 space-y-10 md:pb-10">
      {/* Hero & Unified Search */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Zap className="h-3.5 w-3.5 fill-current" />
            <span>
              {stats
                ? `${new Intl.NumberFormat("vi-VN").format(stats.total)} trạm sạc toàn quốc`
                : "Hệ sinh thái xe điện tại Việt Nam"}
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Tìm trạm sạc, khám phá xe điện và tính chi phí sử dụng thực tế
          </h1>

          <p className="text-sm text-slate-600 sm:text-base leading-relaxed">
            Tra cứu mạng lưới trạm sạc ô tô &amp; xe máy điện trên toàn quốc,
            so sánh thông số kỹ thuật từ nguồn chính hãng và ước tính tiền điện
            so với xe xăng trước khi chuyển đổi.
          </p>

          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-2 pt-2 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="home-search"
                name="homeSearch"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nhập tên tỉnh, đường (VD: Nam Định) hoặc mẫu xe (VF 5, BYD, Quantum)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Tìm kiếm
            </button>
          </form>
        </div>

        {/* 4 Core Ecosystem Entry Points */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/stations"
            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-emerald-600 hover:bg-white"
          >
            <MapPin className="h-5 w-5 text-emerald-600" />
            <div className="mt-2.5 text-sm font-bold text-slate-900">
              Bản đồ trạm sạc
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              Lọc V-Green, ChargeHub QR, xe máy &amp; ô tô theo vị trí
            </div>
          </Link>

          <Link
            href="/vehicles"
            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-sky-600 hover:bg-white"
          >
            <Car className="h-5 w-5 text-sky-600" />
            <div className="mt-2.5 text-sm font-bold text-slate-900">
              Khám phá xe điện
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              Ô tô &amp; xe máy điện VinFast, BYD, Dat Bike kèm nguồn xác thực
            </div>
          </Link>

          <Link
            href="/compare"
            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-slate-900 hover:bg-white"
          >
            <Scale className="h-5 w-5 text-slate-800" />
            <div className="mt-2.5 text-sm font-bold text-slate-900">
              So sánh mẫu xe
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              Đặt lên bàn cân giá bán, pin kWh, tầm hoạt động &amp; cổng sạc
            </div>
          </Link>

          <Link
            href="/tools"
            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-emerald-600 hover:bg-white"
          >
            <Calculator className="h-5 w-5 text-emerald-600" />
            <div className="mt-2.5 text-sm font-bold text-slate-900">
              Tính chi phí &amp; Thời gian sạc
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              So sánh tiền điện vs tiền xăng mỗi tháng và thời gian đầy pin
            </div>
          </Link>
        </div>
      </section>

      {/* Featured Vehicles */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Danh mục xe điện phổ biến
            </h2>
            <p className="text-xs text-slate-500">
              Thông số tham khảo từ website hãng, kèm mạng lưới trạm tương thích
            </p>
          </div>
          <Link
            href="/vehicles"
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            Xem tất cả
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featuredVehicles.map((m) => {
            const minPrice = m.variants.reduce(
              (min, v) => Math.min(min, v.priceVnd),
              m.variants[0]?.priceVnd || 0
            );
            const maxRange = m.variants.reduce(
              (max, v) => Math.max(max, v.rangeKm),
              0
            );
            return (
              <Link
                key={m.id}
                href={`/vehicles/${m.slug}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-900"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {m.brand.name} •{" "}
                      {m.vehicleType === "CAR" ? "Ô tô điện" : "Xe máy điện"}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {m.segment}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {m.name}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {m.summary}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <div>
                    <span className="text-slate-500">Giá từ </span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      {formatTrieu(minPrice)}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-800 tabular-nums">
                    Tới {maxRange} km/sạc
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Latest EV News */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Tin tức &amp; Hạ tầng xe điện
            </h2>
            <p className="text-xs text-slate-500">
              Tổng hợp tiêu đề từ nguồn báo chí công khai, mở trực tiếp bài gốc
            </p>
          </div>
          <Link
            href="/news"
            className="text-sm font-semibold text-sky-700 hover:underline"
          >
            Xem chuyên mục Tin tức
          </Link>
        </div>

        {latestNews.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            Chưa có tin tức mới. Quản trị viên có thể bấm quét tại mục{" "}
            <Link href="/host" className="font-semibold text-sky-700 underline">
              Đối tác / Agent
            </Link>
            .
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {latestNews.map((n) => (
              <a
                key={n.id}
                href={n.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-sky-600"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="rounded bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">
                      {n.detectedPlace || "Toàn quốc"}
                    </span>
                    <span>{n.publisher}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 line-clamp-2">
                    {n.title}
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 mt-1" />
              </a>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
