"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BatteryCharging,
  Calculator,
  CalendarCheck,
  ExternalLink,
  Gauge,
  GitCompareArrows,
  MapPin,
  PlugZap,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { api, EvModel, formatTrieu, formatVnd } from "@/lib/api";

function VehicleDetailContent() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const [model, setModel] = useState<EvModel | null>(null);
  const [compatibleCount, setCompatibleCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    api
      .getVehicleDetail(slug)
      .then((res) => {
        if (cancelled) return;
        setModel(res.model);
        setCompatibleCount(res.compatibleStationsCount);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không tìm thấy thông tin mẫu xe này."
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 py-10 px-4">
        <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
          <div className="h-6 w-36 bg-slate-200 rounded" />
          <div className="h-48 bg-white rounded-2xl border border-slate-200" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !model) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 px-4">
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">
            {error || "Không tìm thấy mẫu xe"}
          </h1>
          <Link
            href="/vehicles"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại danh mục xe
          </Link>
        </div>
      </div>
    );
  }

  const variants = [...(model.variants || [])].sort(
    (a, b) => a.priceVnd - b.priceVnd
  );
  const highlightList = (model.highlights || "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-24 md:pb-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <Link
          href="/vehicles"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Danh mục xe điện
        </Link>

        {/* Hero Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold">
              {model.brand?.name}
            </span>
            <span className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
              {model.vehicleType === "CAR" ? "Ô tô điện" : "Xe máy điện"}
            </span>
            <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
              {model.segment} · Ra mắt {model.releaseYear}
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
                {model.name}
              </h1>
              <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
                {model.summary}
              </p>
              {variants[0] && (
                <div className="mt-4">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Giá tham khảo từ
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                    {variants[0].priceVnd > 0
                      ? formatTrieu(variants[0].priceVnd)
                      : "Tham khảo hãng"}
                  </div>
                </div>
              )}
            </div>
            {model.imageUrl && (
              <div className="w-full md:w-80 lg:w-96 shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 aspect-[16/10]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={model.imageUrl}
                  alt={model.name}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </div>

          {highlightList.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {highlightList.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  {item}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/stations?vehicle=${model.vehicleType}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
            >
              <MapPin className="w-4 h-4" />
              Tìm {compatibleCount.toLocaleString("vi-VN")} trạm sạc tương thích
            </Link>
            <Link
              href={`/compare?slugs=${model.slug}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
            >
              <GitCompareArrows className="w-4 h-4" />
              So sánh với xe khác
            </Link>
            <Link
              href={`/tools?model=${model.slug}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
            >
              <Calculator className="w-4 h-4 text-emerald-600" />
              Tính chi phí vận hành
            </Link>
          </div>
        </div>

        {/* Variants */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Các phiên bản & Thông số kỹ thuật ({variants.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {variants.map((v) => (
              <div
                key={v.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {v.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {v.compatibleNetwork}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-extrabold text-emerald-700">
                        {v.priceVnd > 0 ? formatTrieu(v.priceVnd) : "Tham khảo hãng"}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {v.priceVnd > 0 ? formatVnd(v.priceVnd) : "Chưa có giá VNĐ"}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Gauge className="w-3.5 h-3.5 text-emerald-600" />
                        Quãng đường công bố
                      </div>
                      <div className="font-bold text-slate-900 mt-1">
                        {v.rangeKm} km
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
                        Pin ({v.batteryType})
                      </div>
                      <div className="font-bold text-slate-900 mt-1">
                        {v.batteryKwh} kWh
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Zap className="w-3.5 h-3.5 text-emerald-600" />
                        Công suất động cơ
                      </div>
                      <div className="font-bold text-slate-900 mt-1">
                        {v.motorKw} kW
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <PlugZap className="w-3.5 h-3.5 text-emerald-600" />
                        Cổng sạc
                      </div>
                      <div className="font-bold text-slate-900 mt-1">
                        {v.connectorTypes}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 px-3.5 py-2.5 text-xs text-emerald-900">
                    <span className="font-semibold">Thời gian sạc:</span>{" "}
                    {v.chargeTimeLabel}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <CalendarCheck className="w-3.5 h-3.5 text-slate-400" />
                    Xác thực: {v.verifiedAt}
                  </span>
                  {v.sourceUrl && (
                    <a
                      href={v.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                    >
                      Nguồn công bố
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VehicleDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Đang tải thông tin xe...
        </div>
      }
    >
      <VehicleDetailContent />
    </Suspense>
  );
}
