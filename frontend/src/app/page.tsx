"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import {
  Car,
  ExternalLink,
  LocateFixed,
  Search,
  Zap,
} from "lucide-react";
import {
  api,
  EvModel,
  formatTrieu,
  StationNewsLead,
  StationStats,
} from "@/lib/api";
import { HomeWidgets } from "@/components/home/HomeWidgets";

const Hero3DScene = dynamic(() => import("@/components/home/Hero3DScene"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/90 dark:from-slate-950 dark:via-emerald-950/85 dark:to-teal-950"
    />
  ),
});

const StorytellingSections = dynamic(
  () => import("@/components/home/StorytellingSections"),
  { ssr: true }
);

export default function HomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState<StationStats | null>(null);
  const [displayTotal, setDisplayTotal] = useState<number>(18275);
  const [featuredVehicles, setFeaturedVehicles] = useState<EvModel[]>([]);
  const [latestNews, setLatestNews] = useState<StationNewsLead[]>([]);

  const heroRef = useRef<HTMLDivElement | null>(null);
  const counterObj = useRef({ val: 0 });

  useEffect(() => {
    api.getStationStats().then(setStats).catch(() => {});
    api
      .listVehicles()
      .then((v) => setFeaturedVehicles(v.slice(0, 8)))
      .catch(() => {});
    api
      .listNews()
      .then((n) => setLatestNews(n.slice(0, 6)))
      .catch(() => {});
  }, []);

  // GSAP hero headline stagger + station counter animation
  useEffect(() => {
    const target = stats?.total || 18275;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) {
      const t = setTimeout(() => setDisplayTotal(target), 0);
      return () => clearTimeout(t);
    }

    const ctx = gsap.context(() => {
      gsap.from(".hero-line", {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        ease: "power3.out",
      });

      gsap.to(counterObj.current, {
        val: target,
        duration: 1.4,
        ease: "power2.out",
        onUpdate: () => {
          setDisplayTotal(Math.round(counterObj.current.val));
        },
      });
    }, heroRef);

    return () => ctx.revert();
  }, [stats?.total]);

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
    <main className="w-full pb-20 md:pb-14">
      {/* Full-bleed 3D Hero (100dvh minus 64px header on desktop; stacked with visible Vietnam map on mobile) */}
      <section
        ref={heroRef}
        className="relative w-full md:min-h-[calc(100dvh-4rem)] flex flex-col md:flex-row md:items-center overflow-hidden border-b border-slate-200 dark:border-slate-800 bg-white text-slate-900 dark:bg-slate-950 dark:text-white"
      >
        {/* Subtle gradient scrim for legible text over Vietnam province map (desktop only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 z-[2] bg-gradient-to-r from-white/95 via-white/80 to-transparent dark:from-slate-950/90 dark:via-slate-950/65 dark:to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-8 pb-6 md:py-16">
          <div className="max-w-2xl space-y-5">
            <div className="hero-line inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 dark:border-emerald-400/30 dark:bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 backdrop-blur-md">
              <Zap className="h-3.5 w-3.5 fill-current" />
              <span className="tabular-nums">
                {new Intl.NumberFormat("vi-VN").format(displayTotal)}+ trạm sạc
                &amp; tủ đổi pin toàn quốc
              </span>
            </div>

            <h1 className="hero-line text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-[52px] lg:leading-[1.12]">
              <span className="block">Mạng lưới sạc xe điện</span>
              <span className="block bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 dark:from-emerald-300 dark:via-teal-200 dark:to-sky-300 bg-clip-text text-transparent">
                thông minh tại Việt Nam
              </span>
            </h1>

            <p className="hero-line text-sm text-slate-600 dark:text-slate-300 sm:text-base leading-relaxed max-w-xl">
              Tra cứu trạm sạc ô tô, xe máy điện và tủ đổi pin trên toàn quốc,
              so sánh thông số xe từ nguồn chính hãng và tính chi phí điện vs
              xăng trước khi lăn bánh.
            </p>

            {/* Hero Search */}
            <form
              onSubmit={handleSearch}
              className="hero-line flex flex-col gap-2.5 pt-1 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="home-search"
                  name="homeSearch"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nhập tên tỉnh, đường (VD: Nam Định) hoặc mẫu xe (VF 5, BYD, Quantum)..."
                  className="w-full rounded-xl border border-slate-200 bg-white/95 py-3.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs backdrop-blur-md outline-none focus:border-emerald-600 dark:border-white/15 dark:bg-white/10 dark:text-white dark:focus:border-emerald-400 dark:focus:bg-slate-900/80"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 dark:bg-emerald-500 px-6 py-3.5 text-sm font-bold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-emerald-400 transition-colors shrink-0"
              >
                Tìm kiếm
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="hero-line flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/stations?nearby=1"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 dark:bg-white px-5 py-3 text-xs font-bold text-white dark:text-slate-950 shadow-sm hover:bg-emerald-500 dark:hover:bg-slate-100 transition-colors"
              >
                <LocateFixed className="h-4 w-4 text-white dark:text-emerald-600" />
                <span>Tìm trạm gần tôi</span>
              </Link>
              <Link
                href="/vehicles"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-5 py-3 text-xs font-bold text-slate-800 backdrop-blur-md hover:bg-slate-50 dark:border-white/25 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 transition-colors"
              >
                <Car className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                <span>Khám phá xe điện</span>
              </Link>
            </div>

            {/* Live Network Quick Stats */}
            <div className="hero-line grid grid-cols-3 gap-3 pt-4 max-w-lg">
              <div className="rounded-2xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 shadow-xs backdrop-blur-sm dark:border-white/10 dark:bg-white/5">
                <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {stats
                    ? new Intl.NumberFormat("vi-VN").format(stats.vgreen)
                    : "17.735"}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">VinFast · V-Green</div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 shadow-xs backdrop-blur-sm dark:border-white/10 dark:bg-white/5">
                <div className="text-lg font-extrabold text-teal-700 dark:text-teal-300 tabular-nums">
                  {stats
                    ? new Intl.NumberFormat("vi-VN").format(stats.publicOther)
                    : "540+"}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">Hãng khác &amp; Đổi pin</div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 shadow-xs backdrop-blur-sm dark:border-white/10 dark:bg-white/5">
                <div className="text-lg font-extrabold text-sky-700 dark:text-sky-300 tabular-nums">
                  79+
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">Mẫu xe điện VN</div>
              </div>
            </div>
          </div>
        </div>

        <Hero3DScene />
      </section>

      {/* Actionable Widgets: Nearby + Mini Calculator */}
      <HomeWidgets />

      {/* GSAP ScrollTrigger Ecosystem Storytelling */}
      <StorytellingSections />

      {/* Featured Vehicles */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-12 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
              Danh mục xe điện phổ biến
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Thông số tham khảo từ website hãng, kèm mạng lưới trạm tương thích
            </p>
          </div>
          <Link
            href="/vehicles"
            className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            Xem tất cả
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {featuredVehicles.map((m) => {
            const priced = m.variants
              .map((v) => v.priceVnd)
              .filter((p) => p > 0);
            const minPrice = priced.length > 0 ? Math.min(...priced) : 0;
            const maxRange = m.variants.reduce(
              (max, v) => Math.max(max, v.rangeKm),
              0
            );
            return (
              <Link
                key={m.id}
                href={`/vehicles/${m.slug}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors hover:border-slate-900 dark:hover:border-emerald-500"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      {m.brand.name} •{" "}
                      {m.vehicleType === "CAR" ? "Ô tô điện" : "Xe máy điện"}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                      {m.segment}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                    {m.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {m.summary}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                  <div>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {minPrice > 0
                        ? `Giá từ ${formatTrieu(minPrice)}`
                        : "Tham khảo hãng"}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {maxRange > 0 ? `Tới ${maxRange} km/sạc` : "Đang cập nhật"}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Latest EV News */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-12 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
              Tin tức &amp; Hạ tầng xe điện
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tổng hợp tiêu đề từ nguồn báo chí công khai, mở trực tiếp bài gốc
            </p>
          </div>
          <Link
            href="/news"
            className="text-sm font-semibold text-sky-700 dark:text-sky-400 hover:underline"
          >
            Xem chuyên mục Tin tức
          </Link>
        </div>

        {latestNews.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Chưa có tin tức mới. Quản trị viên có thể bấm quét tại mục{" "}
            <Link
              href="/host"
              className="font-semibold text-sky-700 dark:text-sky-400 underline"
            >
              Đối tác / Agent
            </Link>
            .
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {latestNews.map((n) => (
              <a
                key={n.id}
                href={n.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors hover:border-sky-600"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="rounded bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 font-semibold text-sky-700 dark:text-sky-300">
                      {n.detectedPlace || "Toàn quốc"}
                    </span>
                    <span>{n.publisher}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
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
