"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BatteryCharging,
  Car,
  Check,
  Gauge,
  GitCompareArrows,
  Search,
  Sparkles,
  Zap,
  X,
} from "lucide-react";
import { api, EvBrand, EvModel, formatTrieu } from "@/lib/api";

const PRICE_OPTIONS = [
  { label: "Tất cả mức giá", value: "" },
  { label: "Dưới 50 triệu", value: "50000000" },
  { label: "Dưới 500 triệu", value: "500000000" },
  { label: "Dưới 800 triệu", value: "800000000" },
  { label: "Dưới 1.2 tỷ", value: "1200000000" },
];

function VehiclesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [brands, setBrands] = useState<EvBrand[]>([]);
  const [models, setModels] = useState<EvModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [vehicleType, setVehicleType] = useState<string>(
    searchParams.get("type") || "ALL"
  );
  const [brandSlug, setBrandSlug] = useState<string>(
    searchParams.get("brand") || "ALL"
  );
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [query, setQuery] = useState<string>(searchParams.get("q") || "");
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);

  useEffect(() => {
    api.listBrands().then(setBrands).catch(() => {});
  }, []);

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listVehicles({
        vehicleType: vehicleType !== "ALL" ? vehicleType : undefined,
        brandSlug: brandSlug !== "ALL" ? brandSlug : undefined,
        maxPriceVnd: maxPrice ? Number(maxPrice) : undefined,
        q: query.trim() || undefined,
      });
      setModels(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể tải danh mục xe điện. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [vehicleType, brandSlug, maxPrice, query]);

  useEffect(() => {
    const t = setTimeout(fetchVehicles, 150);
    return () => clearTimeout(t);
  }, [fetchVehicles]);

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  };

  const resetFilters = () => {
    setVehicleType("ALL");
    setBrandSlug("ALL");
    setMaxPrice("");
    setQuery("");
  };

  const hasFilters =
    vehicleType !== "ALL" || brandSlug !== "ALL" || maxPrice !== "" || query !== "";

  const selectedModels = useMemo(
    () => models.filter((m) => compareSlugs.includes(m.slug)),
    [models, compareSlugs]
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-28 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Danh mục xe điện xác thực tại Việt Nam
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Khám phá Ô tô & Xe máy điện
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Thông số kỹ thuật, giá tham khảo kèm nguồn công bố chính hãng và trạm sạc tương thích.
            </p>
          </div>
          <Link
            href="/compare"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors self-start md:self-auto"
          >
            <GitCompareArrows className="w-4 h-4 text-emerald-600" />
            So sánh mẫu xe
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên xe, hãng, phân khúc (VD: VF 5, BYD, Quantum)..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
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

            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              aria-label="Lọc theo mức giá"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {PRICE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[
              { id: "ALL", label: "Tất cả loại xe" },
              { id: "CAR", label: "Ô tô điện" },
              { id: "SCOOTER", label: "Xe máy điện" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setVehicleType(item.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  vehicleType === item.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}

            <span className="h-4 w-px bg-slate-200 mx-1 hidden sm:inline-block" />

            <button
              onClick={() => setBrandSlug("ALL")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                brandSlug === "ALL"
                  ? "bg-emerald-600 text-white"
                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              }`}
            >
              Mọi hãng
            </button>
            {brands.map((b) => (
              <button
                key={b.slug}
                onClick={() => setBrandSlug(b.slug)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  brandSlug === b.slug
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                {b.name}
              </button>
            ))}

            {hasFilters && (
              <button
                onClick={resetFilters}
                className="ml-auto text-xs font-semibold text-slate-500 hover:text-slate-800 underline"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-slate-200 p-5 h-72 animate-pulse space-y-4"
              >
                <div className="h-5 w-24 bg-slate-200 rounded" />
                <div className="h-7 w-48 bg-slate-200 rounded" />
                <div className="h-12 bg-slate-100 rounded" />
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="h-12 bg-slate-100 rounded-xl" />
                  <div className="h-12 bg-slate-100 rounded-xl" />
                  <div className="h-12 bg-slate-100 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3">
            <p className="text-rose-700 font-semibold">{error}</p>
            <button
              onClick={fetchVehicles}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Thử lại
            </button>
          </div>
        ) : models.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <Car className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">
              Không tìm thấy mẫu xe phù hợp
            </h3>
            <p className="text-sm text-slate-600">
              Hãy thử nới lỏng mức giá hoặc đổi từ khóa tìm kiếm.
            </p>
            <button
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {models.map((model) => {
              const sortedVariants = [...(model.variants || [])].sort(
                (a, b) =>
                  (a.priceVnd > 0 ? a.priceVnd : Number.MAX_SAFE_INTEGER) -
                  (b.priceVnd > 0 ? b.priceVnd : Number.MAX_SAFE_INTEGER)
              );
              const baseVariant = sortedVariants[0];
              const maxRange = Math.max(
                0,
                ...(model.variants || []).map((v) => v.rangeKm)
              );
              const isSelected = compareSlugs.includes(model.slug);

              return (
                <div
                  key={model.slug}
                  className={`bg-white rounded-2xl border transition-all flex flex-col justify-between p-5 shadow-xs ${
                    isSelected
                      ? "border-emerald-500 ring-2 ring-emerald-500/20"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold">
                          {model.brand?.name}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                          {model.vehicleType === "CAR" ? "Ô tô điện" : "Xe máy điện"}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-slate-500">
                        {model.segment}
                      </span>
                    </div>

                    <Link href={`/vehicles/${model.slug}`} className="group block">
                      <h2 className="text-xl font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                        {model.name}
                      </h2>
                    </Link>

                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-lg font-extrabold text-emerald-700">
                        {baseVariant && baseVariant.priceVnd > 0
                          ? `Từ ${formatTrieu(baseVariant.priceVnd)}`
                          : "Tham khảo hãng"}
                      </span>
                      {model.variants.length > 1 && (
                        <span className="text-xs text-slate-500">
                          ({model.variants.length} phiên bản)
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
                      {model.summary}
                    </p>

                    <div className="grid grid-cols-3 gap-2 mt-4">
                      <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                        <div className="flex items-center gap-1 text-[11px] text-slate-500">
                          <Gauge className="w-3 h-3 text-emerald-600" />
                          Tầm chạy
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-0.5">
                          {maxRange > 0 ? `${maxRange} km` : "—"}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                        <div className="flex items-center gap-1 text-[11px] text-slate-500">
                          <BatteryCharging className="w-3 h-3 text-emerald-600" />
                          Pin
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-0.5">
                          {baseVariant ? `${baseVariant.batteryKwh} kWh` : "—"}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                        <div className="flex items-center gap-1 text-[11px] text-slate-500">
                          <Zap className="w-3 h-3 text-emerald-600" />
                          Công suất
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-0.5">
                          {baseVariant ? `${baseVariant.motorKw} kW` : "—"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-100">
                    <Link
                      href={`/vehicles/${model.slug}`}
                      className="flex-1 text-center py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                      Xem thông số
                    </Link>
                    <button
                      onClick={() => toggleCompare(model.slug)}
                      className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                        isSelected
                          ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Đã chọn
                        </>
                      ) : (
                        <>
                          <GitCompareArrows className="w-3.5 h-3.5" />
                          So sánh
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Compare Bar */}
      {compareSlugs.length > 0 && (
        <div className="fixed bottom-18 md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl bg-slate-900 text-white rounded-2xl shadow-xl border border-slate-700 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-emerald-400">
              So sánh ({compareSlugs.length}/3):
            </span>
            {selectedModels.map((m) => (
              <span
                key={m.slug}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-medium"
              >
                {m.name}
                <button
                  onClick={() => toggleCompare(m.slug)}
                  aria-label={`Bỏ ${m.name}`}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={() => setCompareSlugs([])}
              className="text-xs text-slate-400 hover:text-white px-2 py-1"
            >
              Xóa
            </button>
            <button
              onClick={() =>
                router.push(`/compare?slugs=${compareSlugs.join(",")}`)
              }
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors"
            >
              So sánh ngay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VehiclesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Đang tải danh mục xe điện...
        </div>
      }
    >
      <VehiclesContent />
    </Suspense>
  );
}
