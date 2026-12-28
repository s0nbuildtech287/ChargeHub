"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  BatteryCharging,
  Calculator,
  Car,
  MapPin,
  Newspaper,
  Scale,
} from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const STORY_STEPS = [
  {
    id: "map",
    badge: "01 · Mạng lưới trạm sạc & Tủ đổi pin",
    title: "Tìm đúng trạm sạc hoặc tủ đổi pin trong vài giây",
    desc: "Phân tách rõ VinFast · V-Green, các hãng sạc thứ ba và tủ đổi pin xe máy điện. Hỗ trợ lọc cổng sạc, xem địa chỉ chi tiết và chỉ đường ngay.",
    href: "/stations",
    cta: "Mở bản đồ trạm sạc",
    accent: "from-emerald-500 to-teal-500",
    bgTint: "bg-emerald-50/70 dark:bg-emerald-950/30",
    icon: MapPin,
    pills: ["Gần tôi 1–10 km", "Trạm sạc & Tủ đổi pin", "Báo cáo thời gian thực"],
  },
  {
    id: "compare",
    badge: "02 · Khám phá & So sánh xe điện",
    title: "Đặt các mẫu xe điện lên bàn cân thông số thực tế",
    desc: "Từ xe máy điện phổ thông đến SUV điện. Đối chiếu giá bán, dung lượng pin kWh, quãng đường công bố và chuẩn cổng sạc tương thích.",
    href: "/compare",
    cta: "So sánh xe ngay",
    accent: "from-sky-500 to-cyan-500",
    bgTint: "bg-sky-50/70 dark:bg-sky-950/30",
    icon: Scale,
    pills: ["Ô tô & Xe máy điện", "Nguồn hãng xác thực", "Lưu danh sách so sánh"],
  },
  {
    id: "tools",
    badge: "03 · Công cụ tính chi phí thông minh",
    title: "Biết trước tiền điện mỗi tháng & thời gian sạc đầy",
    desc: "Ước tính chi phí vận hành xe điện so với xe xăng theo thói quen đi lại thực tế và tính nhanh thời gian sạc theo công suất trụ.",
    href: "/tools",
    cta: "Dùng bộ công cụ",
    accent: "from-teal-500 to-emerald-600",
    bgTint: "bg-teal-50/70 dark:bg-teal-950/30",
    icon: Calculator,
    pills: ["Điện vs Xăng", "Thời gian sạc kW", "Lưu cấu hình cá nhân"],
  },
  {
    id: "news",
    badge: "04 · Tin tức hạ tầng & Cộng đồng",
    title: "Cập nhật trạm mới mở và đánh giá từ tài xế thật",
    desc: "Theo dõi tin tức mở rộng hạ tầng trạm sạc trên toàn quốc, lưu trạm yêu thích vào tài khoản và đóng góp trạng thái trạm cho cộng đồng.",
    href: "/news",
    cta: "Đọc tin hạ tầng",
    accent: "from-indigo-500 to-sky-500",
    bgTint: "bg-indigo-50/70 dark:bg-indigo-950/30",
    icon: Newspaper,
    pills: ["Tin hạ tầng mỗi ngày", "Đánh giá trụ trống/đông", "Trạm yêu thích đồng bộ"],
  },
];

export default function StorytellingSections() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".story-card").forEach((card, idx) => {
        gsap.from(card, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          delay: idx * 0.05,
          ease: "power2.out",
          scrollTrigger: {
            trigger: card,
            start: "top 86%",
            once: true,
          },
        });
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={rootRef}
      className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-12 space-y-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <BatteryCharging className="h-4 w-4" />
            Hệ sinh thái ChargeHub
          </span>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
            Một nền tảng cho toàn bộ hành trình xe điện
          </h2>
        </div>
        <p className="max-w-md text-xs text-slate-600 dark:text-slate-400">
          Từ lúc cân nhắc chọn xe, tính bài toán chi phí đến tìm trạm sạc hoặc
          tủ đổi pin mỗi ngày trên đường.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {STORY_STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.id}
              className={`story-card relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 ${step.bgTint} p-6 sm:p-7 flex flex-col justify-between gap-5`}
            >
              {/* Soft decorative gradient blob */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gradient-to-br ${step.accent} opacity-15 blur-2xl`}
              />

              <div className="relative space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 px-3 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {step.badge}
                  </span>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${step.accent} text-white shadow-sm`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-50 sm:text-xl">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.desc}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {step.pills.map((pill) => (
                    <span
                      key={pill}
                      className="rounded-lg bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-700/70 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="relative pt-2">
                <Link
                  href={step.href}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white px-4 py-2.5 text-xs font-bold text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
                >
                  <span>{step.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Car/Scooter Banner */}
      <div className="story-card flex flex-col items-start justify-between gap-4 rounded-3xl border border-emerald-200/80 dark:border-emerald-900/70 bg-gradient-to-r from-slate-900 via-emerald-950 to-teal-950 p-6 text-white sm:flex-row sm:items-center sm:p-7">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
            <Car className="h-6 w-6" />
          </div>
          <div>
            <div className="text-base font-extrabold sm:text-lg">
              Đang tìm xe máy điện hoặc ô tô điện phù hợp?
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Lọc theo tầm giá, quãng đường di chuyển và xem ngay bản đồ trạm sạc tương thích.
            </p>
          </div>
        </div>
        <Link
          href="/vehicles"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors shrink-0"
        >
          <span>Khám phá xe điện</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
