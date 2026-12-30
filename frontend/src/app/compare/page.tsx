"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Bookmark, ExternalLink, GitCompareArrows, Plus, X } from "lucide-react";
import { api, EvModel, formatTrieu } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";

const PRESETS = [
  { label: "VF 5 vs BYD Dolphin", slugs: ["vf-5", "byd-dolphin"] },
  { label: "VF 6 vs BYD Atto 3", slugs: ["vf-6", "byd-atto-3"] },
  { label: "Evo200 vs Quantum S1", slugs: ["evo200", "quantum-s1"] },
];

function CompareContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { requireAuth } = useAuth();
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const initialSlugs = (searchParams.get("slugs") || "vf-5,byd-dolphin")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const [allModels, setAllModels] = useState<EvModel[]>([]);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(initialSlugs);
  const [compared, setCompared] = useState<EvModel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listVehicles().then(setAllModels).catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedSlugs.length === 0) return;
    let cancelled = false;
    api
      .compareVehicles(selectedSlugs)
      .then((res) => {
        if (!cancelled) {
          setCompared(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCompared([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSlugs]);

  const effectiveCompared = selectedSlugs.length === 0 ? [] : compared;
  const effectiveLoading = selectedSlugs.length > 0 && loading;

  const updateSlugs = (next: string[]) => {
    const clean = Array.from(new Set(next.filter(Boolean))).slice(0, 3);
    setSelectedSlugs(clean);
    router.replace(
      clean.length > 0 ? `/compare?slugs=${clean.join(",")}` : "/compare",
      { scroll: false }
    );
  };

  const handleSelectSlot = (index: number, newSlug: string) => {
    const next = [...selectedSlugs];
    if (!newSlug) {
      next.splice(index, 1);
    } else {
      next[index] = newSlug;
    }
    updateSlugs(next);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-24 md:pb-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Link
              href="/vehicles"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 mb-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Danh mục xe điện
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <GitCompareArrows className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              So sánh thông số xe điện
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => updateSlugs(p.slugs)}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-700 transition-colors"
              >
                {p.label}
              </button>
            ))}
            {selectedSlugs.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  requireAuth(async () => {
                    await api.updateMyProfile({
                      savedCompareSlugs: selectedSlugs.join(","),
                    });
                    setSavedNotice("Đã lưu danh sách so sánh vào tài khoản");
                    setTimeout(() => setSavedNotice(null), 3000);
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{savedNotice || "Lưu so sánh"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Selector Slots */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((slot) => {
            const currentSlug = selectedSlugs[slot] || "";
            return (
              <div
                key={slot}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-2 shadow-xs"
              >
                <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center justify-center shrink-0">
                  {slot + 1}
                </span>
                <select
                  value={currentSlug}
                  onChange={(e) => handleSelectSlot(slot, e.target.value)}
                  aria-label={`Chọn xe thứ ${slot + 1}`}
                  className="flex-1 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-transparent focus:outline-none"
                >
                  <option value="">+ Chọn mẫu xe...</option>
                  {allModels.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.brand?.name} {m.name} (
                      {m.vehicleType === "CAR" ? "Ô tô" : "Xe máy"})
                    </option>
                  ))}
                </select>
                {currentSlug && (
                  <button
                    onClick={() => handleSelectSlot(slot, "")}
                    aria-label="Xóa xe khỏi so sánh"
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Comparison Table */}
        {effectiveLoading ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Đang tải dữ liệu so sánh...
          </div>
        ) : effectiveCompared.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
            <Plus className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Chọn ít nhất 1 mẫu xe ở trên để bắt đầu so sánh thông số.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                  <th className="p-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-48">
                    Tiêu chí
                  </th>
                  {effectiveCompared.map((m) => (
                    <th key={m.slug} className="p-4 align-top">
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-900 dark:bg-slate-700 text-white text-[10px] font-bold mb-1">
                        {m.brand?.name}
                      </span>
                      <Link
                        href={`/vehicles/${m.slug}`}
                        className="block text-lg font-extrabold text-slate-900 dark:text-slate-50 hover:text-emerald-600 dark:hover:text-emerald-400"
                      >
                        {m.name}
                      </Link>
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {m.segment} · {m.releaseYear}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {[
                  {
                    label: "Loại phương tiện",
                    render: (m: EvModel) =>
                      m.vehicleType === "CAR" ? "Ô tô điện" : "Xe máy điện",
                  },
                  {
                    label: "Giá tham khảo (từ)",
                    render: (m: EvModel) => {
                      const priced = (m.variants || [])
                        .map((v) => v.priceVnd)
                        .filter((p) => p > 0);
                      const minP = priced.length > 0 ? Math.min(...priced) : 0;
                      return (
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">
                          {minP > 0 ? formatTrieu(minP) : "Tham khảo hãng"}
                        </span>
                      );
                    },
                  },
                  {
                    label: "Dung lượng pin",
                    render: (m: EvModel) =>
                      m.variants
                        ?.map((v) => `${v.batteryKwh} kWh (${v.name})`)
                        .join(" / ") || "—",
                  },
                  {
                    label: "Quãng đường công bố",
                    render: (m: EvModel) =>
                      m.variants?.map((v) => `${v.rangeKm} km`).join(" / ") ||
                      "—",
                  },
                  {
                    label: "Công suất động cơ",
                    render: (m: EvModel) =>
                      m.variants?.map((v) => `${v.motorKw} kW`).join(" / ") ||
                      "—",
                  },
                  {
                    label: "Thời gian sạc",
                    render: (m: EvModel) =>
                      m.variants?.[0]?.chargeTimeLabel || "—",
                  },
                  {
                    label: "Công nghệ pin",
                    render: (m: EvModel) => m.variants?.[0]?.batteryType || "—",
                  },
                  {
                    label: "Cổng sạc",
                    render: (m: EvModel) =>
                      m.variants?.[0]?.connectorTypes || "—",
                  },
                  {
                    label: "Hệ sinh thái trạm sạc",
                    render: (m: EvModel) =>
                      m.variants?.[0]?.compatibleNetwork || "—",
                  },
                  {
                    label: "Nguồn & Ngày xác thực",
                    render: (m: EvModel) => {
                      const v = m.variants?.[0];
                      if (!v) return "—";
                      return (
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {v.verifiedAt}
                          </div>
                          {v.sourceUrl && (
                            <a
                              href={v.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              Trang công bố
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      );
                    },
                  },
                ].map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="p-4 font-semibold text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
                      {row.label}
                    </td>
                    {effectiveCompared.map((m) => (
                      <td key={m.slug} className="p-4 text-slate-900 dark:text-slate-100 align-top">
                        {row.render(m)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Đang tải công cụ so sánh...
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
