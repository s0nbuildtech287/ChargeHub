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
  SlidersHorizontal,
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

const RANGE_OPTIONS = [
  { label: "Mọi tầm chạy", value: 0 },
  { label: "Từ 150 km/sạc", value: 150 },
  { label: "Từ 300 km/sạc", value: 300 },
  { label: "Từ 400 km/sạc", value: 400 },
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
    searchParams.get("brand") || "vinfast"
  );
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [minRange, setMinRange] = useState<number>(0);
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

  const filteredModels = useMemo(() => {
    if (minRange <= 0) return models;
    return models.filter((m) =>
      (m.variants || []).some((v) => v.rangeKm >= minRange)
    );
  }, [models, minRange]);

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  };

  const resetFilters = () => {
    setVehicleType("ALL");
    setBrandSlug("vinfast");
    setMaxPrice("");
    setMinRange(0);
    setQuery("");
  };

  const hasFilters =
    vehicleType !== "ALL" ||
    brandSlug !== "vinfast" ||
    maxPrice !== "" ||
    minRange > 0 ||
    query !== "";

  const selectedModels = useMemo(
    () => models.filter((m) => compareSlugs.includes(m.slug)),
    [models, compareSlugs]
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-28 md:pb-12">
      {/* Full-bleed Page Header */}
      <section className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Danh mục xe điện xác thực tại Việt Nam
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
              Hệ sinh thái Ô tô &amp; Xe máy điện VinFast
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Đầy đủ các dòng xe điện VinFast từ thế hệ đầu đến mới nhất kèm hình ảnh, thông số và trạm sạc V-Green.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start md:self-auto">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredModels.length} mẫu xe
            </span>
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors"
            >
              <GitCompareArrows className="w-4 h-4" />
              So sánh mẫu xe
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content: Sticky Left Sidebar + Auto-fill Grid */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-6 flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Sticky Filter Sidebar */}
        <aside className="w-full lg:w-72 shrink-0 lg:sticky lg:top-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Bộ lọc xe điện
            </h2>
            {hasFilters && (
              <button
                onClick={resetFilters}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Đặt lại
              </button>
            )}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên xe, hãng..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Xóa từ khóa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Vehicle Type */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Loại phương tiện
            </div>
            <div className="grid grid-cols-3 lg:grid-cols-1 gap-1.5">
              {[
                { id: "ALL", label: "Tất cả" },
                { id: "CAR", label: "Ô tô điện" },
                { id: "SCOOTER", label: "Xe máy điện" },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setVehicleType(item.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors ${
                    vehicleType === item.id
                      ? "bg-slate-900 dark:bg-emerald-600 text-white"
                      : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Max Price */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Mức giá tối đa
            </label>
            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              aria-label="Lọc theo mức giá"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {PRICE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Min Range */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tầm chạy tối thiểu
            </label>
            <select
              value={minRange}
              onChange={(e) => setMinRange(Number(e.target.value))}
              aria-label="Lọc theo tầm chạy"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Brands (Focused on VinFast) */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Thương hiệu
            </div>
            <div className="flex flex-wrap gap-1.5">
              {brands
                .filter((b) => b.slug === "vinfast")
                .map((b) => (
                  <button
                    key={b.slug}
                    onClick={() => setBrandSlug(b.slug)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-600 text-white"
                  >
                    {b.name} (Chính hãng)
                  </button>
                ))}
            </div>
          </div>
        </aside>

        {/* Right Grid */}
        <div className="flex-1 min-w-0 w-full">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 h-72 animate-pulse space-y-4"
                >
                  <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-7 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-12 bg-slate-100 dark:bg-slate-800/60 rounded" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900 p-8 text-center space-y-3">
              <p className="text-rose-700 dark:text-rose-400 font-semibold">
                {error}
              </p>
              <button
                onClick={fetchVehicles}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold"
              >
                Thử lại
              </button>
            </div>
          ) : filteredModels.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
              <Car className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                Không tìm thấy mẫu xe phù hợp
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Hãy thử nới lỏng mức giá, tầm chạy hoặc đổi từ khóa tìm kiếm.
              </p>
              <button
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
              {filteredModels.map((model) => {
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
                    className={`bg-white dark:bg-slate-900 rounded-2xl border transition-all flex flex-col justify-between p-5 shadow-xs ${
                      isSelected
                        ? "border-emerald-500 ring-2 ring-emerald-500/20"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div>
                      {model.imageUrl && (
                        <Link
                          href={`/vehicles/${model.slug}`}
                          className="block mb-3.5 overflow-hidden rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 relative aspect-[16/10]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={model.imageUrl}
                            alt={model.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                          {model.releaseYear > 0 && (
                            <span className="absolute top-2 right-2 rounded-md bg-slate-950/75 backdrop-blur-xs px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                              {model.releaseYear}
                            </span>
                          )}
                        </Link>
                      )}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-md bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold">
                            {model.brand?.name}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                            {model.vehicleType === "CAR"
                              ? "Ô tô điện"
                              : "Xe máy điện"}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                          {model.segment}
                        </span>
                      </div>

                      <Link
                        href={`/vehicles/${model.slug}`}
                        className="group block"
                      >
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {model.name}
                        </h2>
                      </Link>

                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-400">
                          {baseVariant && baseVariant.priceVnd > 0
                            ? `Từ ${formatTrieu(baseVariant.priceVnd)}`
                            : "Tham khảo hãng"}
                        </span>
                        {model.variants.length > 1 && (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            ({model.variants.length} phiên bản)
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-2.5 line-clamp-2 leading-relaxed">
                        {model.summary}
                      </p>

                      <div className="grid grid-cols-3 gap-2 mt-4">
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5 border border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <Gauge className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            Tầm chạy
                          </div>
                          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                            {maxRange > 0 ? `${maxRange} km` : "—"}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5 border border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <BatteryCharging className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            Pin
                          </div>
                          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                            {baseVariant ? `${baseVariant.batteryKwh} kWh` : "—"}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5 border border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <Zap className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            Công suất
                          </div>
                          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                            {baseVariant ? `${baseVariant.motorKw} kW` : "—"}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <Link
                        href={`/vehicles/${model.slug}`}
                        className="flex-1 text-center py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
                      >
                        Xem thông số
                      </Link>
                      <button
                        onClick={() => toggleCompare(model.slug)}
                        className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                          isSelected
                            ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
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
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center text-sm text-slate-500">
          Đang tải danh mục xe điện...
        </div>
      }
    >
      <VehiclesContent />
    </Suspense>
  );
}
