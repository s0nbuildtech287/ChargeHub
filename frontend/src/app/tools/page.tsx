"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BatteryCharging,
  Bookmark,
  Calculator,
  Clock,
  Fuel,
  Info,
  Zap,
} from "lucide-react";
import { api, EvModel, formatVnd } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";

function ToolsContent() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("model") || "";
  const { requireAuth } = useAuth();
  const [savedCfgNotice, setSavedCfgNotice] = useState<string | null>(null);

  const [tab, setTab] = useState<"cost" | "charge">("cost");
  const [models, setModels] = useState<EvModel[]>([]);
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);

  // Cost comparison state
  const [monthlyKm, setMonthlyKm] = useState(1200);
  const [batteryKwh, setBatteryKwh] = useState(37.23);
  const [rangeKm, setRangeKm] = useState(326);
  const [elecPrice, setElecPrice] = useState(3858);
  const [gasPrice, setGasPrice] = useState(21500);
  const [gasLitersPer100Km, setGasLitersPer100Km] = useState(7.0);

  // Charging estimator state
  const [socFrom, setSocFrom] = useState(20);
  const [socTo, setSocTo] = useState(80);
  const [chargerKw, setChargerKw] = useState(60);

  useEffect(() => {
    api
      .listVehicles()
      .then((list) => {
        setModels(list);
        if (initialSlug) {
          const found = list.find((m) => m.slug === initialSlug);
          if (found?.variants?.[0]) {
            const v = found.variants[0];
            setBatteryKwh(v.batteryKwh);
            setRangeKm(v.rangeKm);
            setGasLitersPer100Km(found.vehicleType === "SCOOTER" ? 2.2 : 7.0);
          }
        }
      })
      .catch(() => {});
  }, [initialSlug]);

  const handleSelectModel = (slug: string) => {
    setSelectedSlug(slug);
    const found = models.find((m) => m.slug === slug);
    if (found?.variants?.[0]) {
      const v = found.variants[0];
      setBatteryKwh(v.batteryKwh);
      setRangeKm(v.rangeKm);
      setGasLitersPer100Km(found.vehicleType === "SCOOTER" ? 2.2 : 7.0);
    }
  };

  const costResult = useMemo(() => {
    const safeRange = Math.max(rangeKm, 1);
    const kwhPerKm = (batteryKwh / safeRange) * 1.1; // +10% charging loss
    const monthlyKwh = monthlyKm * kwhPerKm;
    const evMonthlyVnd = Math.round(monthlyKwh * elecPrice);

    const gasMonthlyLiters = (monthlyKm / 100) * gasLitersPer100Km;
    const gasMonthlyVnd = Math.round(gasMonthlyLiters * gasPrice);
    const savedMonthlyVnd = gasMonthlyVnd - evMonthlyVnd;

    return {
      kwhPer100Km: (kwhPerKm * 100).toFixed(1),
      evMonthlyVnd,
      gasMonthlyVnd,
      savedMonthlyVnd,
      savedYearlyVnd: savedMonthlyVnd * 12,
      evPerKm: Math.round(evMonthlyVnd / Math.max(monthlyKm, 1)),
      gasPerKm: Math.round(gasMonthlyVnd / Math.max(monthlyKm, 1)),
    };
  }, [monthlyKm, batteryKwh, rangeKm, elecPrice, gasPrice, gasLitersPer100Km]);

  const chargeResult = useMemo(() => {
    const pctDelta = Math.max(0, socTo - socFrom);
    const neededKwh = (batteryKwh * pctDelta) / 100;
    // Account for slower taper above 80% SoC
    const effectiveKw = socTo > 80 ? chargerKw * 0.78 : chargerKw * 0.9;
    const hours = neededKwh / Math.max(effectiveKw, 0.5);
    const totalMinutes = Math.round(hours * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    const estCostVnd = Math.round(neededKwh * 1.08 * elecPrice);

    return {
      neededKwh: neededKwh.toFixed(1),
      timeLabel: h > 0 ? `${h} giờ ${m} phút` : `${m} phút`,
      estCostVnd,
    };
  }, [batteryKwh, socFrom, socTo, chargerKw, elecPrice]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-24 md:pb-12">
      <section className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold mb-2">
              <Calculator className="w-3.5 h-3.5" />
              Công cụ tính toán chi phí thực tế
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
              Ước tính Chi phí &amp; Thời gian sạc
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Chọn mẫu xe có sẵn hoặc nhập thông số thực tế để tính chi phí vận hành hàng tháng.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 gap-1 self-start md:self-auto">
            <button
              onClick={() => setTab("cost")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                tab === "cost"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
              }`}
            >
              <Fuel className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              So sánh Điện vs Xăng
            </button>
            <button
              onClick={() => setTab("charge")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                tab === "charge"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
              }`}
            >
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Thời gian &amp; Chi phí sạc
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Vehicle Preset Picker */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 shrink-0">
            Nạp thông số từ xe:
          </label>
          <select
            value={selectedSlug}
            onChange={(e) => handleSelectModel(e.target.value)}
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">Tùy chỉnh thông số thủ công</option>
            {models.map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.brand?.name} {m.name} (
                {m.variants?.[0]
                  ? `${m.variants[0].batteryKwh} kWh · ${m.variants[0].rangeKm} km`
                  : ""}
                )
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              requireAuth(async () => {
                await api.updateMyProfile({
                  savedToolConfigJson: JSON.stringify({
                    monthlyKm,
                    batteryKwh,
                    rangeKm,
                    elecPrice,
                    gasPrice,
                    gasLitersPer100Km,
                    socFrom,
                    socTo,
                    chargerKw,
                  }),
                });
                setSavedCfgNotice("Đã lưu cấu hình!");
                setTimeout(() => setSavedCfgNotice(null), 3000);
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shrink-0"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{savedCfgNotice || "Lưu cấu hình"}</span>
          </button>
        </div>

        {tab === "cost" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                Thông số đầu vào
              </h2>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Quãng đường đi mỗi tháng
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {monthlyKm.toLocaleString("vi-VN")} km/tháng
                  </span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={6000}
                  step={100}
                  value={monthlyKm}
                  onChange={(e) => setMonthlyKm(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Dung lượng pin (kWh)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    value={batteryKwh}
                    onChange={(e) => setBatteryKwh(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Quãng đường 1 lần sạc (km)
                  </label>
                  <input
                    type="number"
                    min={20}
                    value={rangeKm}
                    onChange={(e) => setRangeKm(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Đơn giá điện sạc (đ/kWh)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {[
                    { label: "Sạc tại nhà (2.500đ)", val: 2500 },
                    { label: "Trạm V-Green (3.858đ)", val: 3858 },
                    { label: "Trạm bên thứ 3 (4.500đ)", val: 4500 },
                  ].map((p) => (
                    <button
                      key={p.val}
                      onClick={() => setElecPrice(p.val)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        elecPrice === p.val
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  step={100}
                  value={elecPrice}
                  onChange={(e) => setElecPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Giá xăng tham khảo (đ/lít)
                  </label>
                  <input
                    type="number"
                    step={500}
                    value={gasPrice}
                    onChange={(e) => setGasPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Tiêu hao xe xăng đối chứng (lít/100km)
                  </label>
                  <input
                    type="number"
                    step={0.5}
                    value={gasLitersPer100Km}
                    onChange={(e) =>
                      setGasLitersPer100Km(Number(e.target.value))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-5 shadow-sm">
                <div>
                  <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                    Chênh lệch nhiên liệu dự kiến
                  </div>
                  <div className="text-3xl font-extrabold mt-1">
                    {costResult.savedMonthlyVnd >= 0 ? "Tiết kiệm " : "Cao hơn "}
                    {formatVnd(Math.abs(costResult.savedMonthlyVnd))}
                    <span className="text-sm font-normal text-slate-400">
                      {" "}
                      / tháng
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 mt-1">
                    Tương đương{" "}
                    <span className="font-bold text-white">
                      {formatVnd(Math.abs(costResult.savedYearlyVnd))}
                    </span>{" "}
                    mỗi năm
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800">
                  <div className="rounded-xl bg-slate-800/80 p-3.5">
                    <div className="text-xs text-emerald-400 font-semibold">
                      Chi phí điện/tháng
                    </div>
                    <div className="text-lg font-bold mt-1">
                      {formatVnd(costResult.evMonthlyVnd)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      ~{formatVnd(costResult.evPerKm)}/km
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-800/80 p-3.5">
                    <div className="text-xs text-amber-400 font-semibold">
                      Chi phí xăng/tháng
                    </div>
                    <div className="text-lg font-bold mt-1">
                      {formatVnd(costResult.gasMonthlyVnd)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      ~{formatVnd(costResult.gasPerKm)}/km
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 text-xs text-amber-900 dark:text-amber-200 flex gap-2.5">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Giả định tính toán:</strong> Bao gồm ~10% hao hụt truyền tải khi sạc ({costResult.kwhPer100Km} kWh/100km), chưa tính phí thuê pin (nếu có), bảo dưỡng định kỳ hoặc phí gửi xe.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                Ước tính phiên sạc
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Dung lượng pin xe (kWh)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={batteryKwh}
                    onChange={(e) => setBatteryKwh(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Đơn giá tại trạm (đ/kWh)
                  </label>
                  <input
                    type="number"
                    step={100}
                    value={elecPrice}
                    onChange={(e) => setElecPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    <span>Pin hiện tại</span>
                    <span className="text-emerald-700 dark:text-emerald-400">{socFrom}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={95}
                    step={5}
                    value={socFrom}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSocFrom(val);
                      if (val >= socTo) setSocTo(Math.min(100, val + 5));
                    }}
                    className="w-full accent-emerald-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    <span>Mục tiêu sạc</span>
                    <span className="text-emerald-700 dark:text-emerald-400">{socTo}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    step={5}
                    value={socTo}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSocTo(val);
                      if (val <= socFrom) setSocFrom(Math.max(0, val - 5));
                    }}
                    className="w-full accent-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Công suất trụ sạc (kW)
                </label>
                <div className="flex flex-wrap gap-2">
                  {[3.3, 11, 30, 60, 150].map((kw) => (
                    <button
                      key={kw}
                      onClick={() => setChargerKw(kw)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                        chargerKw === kw
                          ? "bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {kw} kW
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                  <Zap className="w-4 h-4" />
                  Kết quả ước tính
                </div>
                <div>
                  <div className="text-xs text-slate-400">
                    Thời gian sạc dự kiến
                  </div>
                  <div className="text-3xl font-extrabold mt-1">
                    {chargeResult.timeLabel}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800">
                  <div className="rounded-xl bg-slate-800/80 p-3.5">
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                      <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
                      Lượng điện nạp
                    </div>
                    <div className="text-lg font-bold mt-1">
                      {chargeResult.neededKwh} kWh
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-800/80 p-3.5">
                    <div className="text-xs text-slate-400">
                      Chi phí dự kiến
                    </div>
                    <div className="text-lg font-bold text-emerald-400 mt-1">
                      {formatVnd(chargeResult.estCostVnd)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 text-xs text-amber-900 dark:text-amber-200 flex gap-2.5">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Tốc độ sạc thực tế phụ thuộc vào công suất nhận tối đa của xe (OBC/DC max), nhiệt độ pin và hệ thống giảm dòng khi pin vượt 80%.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ToolsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center text-sm text-slate-500">
          Đang tải công cụ tính toán...
        </div>
      }
    >
      <ToolsContent />
    </Suspense>
  );
}
