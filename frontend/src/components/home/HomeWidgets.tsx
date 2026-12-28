"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BatteryCharging,
  Calculator,
  LocateFixed,
  MapPin,
  Navigation,
} from "lucide-react";
import { api, formatVnd, Station } from "@/lib/api";
import {
  facilityBadge,
  formatStationAddress,
  formatStationTitle,
  operatorBadge,
} from "@/components/stations/stationBadges";

export function HomeWidgets() {
  // Nearby Widget state
  const [nearbyStations, setNearbyStations] = useState<Station[]>([]);
  const [locating, setLocating] = useState(false);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [hasSearchedNearby, setHasSearchedNearby] = useState(false);

  // Mini EV vs Gas Calculator state
  const [dailyKm, setDailyKm] = useState(35);
  const [vehicleMode, setVehicleMode] = useState<"SCOOTER" | "CAR">("CAR");

  const handleFindNearby = () => {
    if (!navigator.geolocation) {
      setNearbyError("Trình duyệt không hỗ trợ định vị. Hãy chọn khu vực trên bản đồ.");
      return;
    }
    setLocating(true);
    setNearbyError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const data = await api.listNearbyStations({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            radius: 5,
            limit: 4,
          });
          setNearbyStations(data);
          setHasSearchedNearby(true);
        } catch {
          setNearbyError("Không tải được danh sách trạm quanh bạn.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setNearbyError(
          "Chưa cấp quyền vị trí. Bạn có thể mở bản đồ để chọn tỉnh/thành."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Monthly & Yearly Savings Math (Vietnam reference: ~23,000đ/L RON95, ~3,858đ/kWh public charging)
  const monthlyKm = dailyKm * 30;
  const gasCostMonth =
    vehicleMode === "CAR"
      ? Math.round((monthlyKm / 100) * 7.2 * 23000)
      : Math.round((monthlyKm / 100) * 2.2 * 23000);
  const evCostMonth =
    vehicleMode === "CAR"
      ? Math.round((monthlyKm / 100) * 14.5 * 3858)
      : Math.round((monthlyKm / 100) * 2.4 * 3000);
  const monthlySavings = Math.max(0, gasCostMonth - evCostMonth);
  const yearlySavings = monthlySavings * 12;

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Widget 1: Nearby Stations */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <MapPin className="h-3.5 w-3.5" />
                Dùng ngay
              </span>
              <h2 className="mt-2.5 text-xl font-bold text-slate-900 dark:text-slate-50">
                Trạm sạc &amp; Tủ đổi pin gần bạn
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Bấm tìm vị trí để xem các điểm sạc trong bán kính 5 km quanh bạn.
              </p>
            </div>
            <button
              type="button"
              onClick={handleFindNearby}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors shrink-0"
            >
              <LocateFixed className="h-4 w-4" />
              <span>{locating ? "Đang định vị..." : "Tìm quanh tôi"}</span>
            </button>
          </div>

          {nearbyError && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
              {nearbyError}
            </div>
          )}

          {hasSearchedNearby ? (
            nearbyStations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                Không tìm thấy trạm nào trong bán kính 5 km. Thử mở bản đồ để mở rộng lên 10 km.
              </div>
            ) : (
              <div className="space-y-2.5">
                {nearbyStations.map((st) => {
                  const op = operatorBadge(st);
                  const fac = facilityBadge(st);
                  return (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                            {formatStationTitle(st)}
                          </span>
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${op.cls}`}>
                            {op.text}
                          </span>
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${fac.cls}`}>
                            {fac.label}
                          </span>
                        </div>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {formatStationAddress(st)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {typeof st.distanceKm === "number" && (
                          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {st.distanceKm.toFixed(1)} km
                          </span>
                        )}
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Chỉ đường"
                          className="rounded-lg bg-sky-50 dark:bg-sky-950/60 p-2 text-sky-700 dark:text-sky-300 hover:bg-sky-100"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Hà Nội", href: "/stations?city=Hanoi" },
                { label: "TP.HCM", href: "/stations?city=HCMC" },
                { label: "Đà Nẵng", href: "/stations?city=Da%20Nang" },
                { label: "Toàn quốc", href: "/stations?city=ALL" },
              ].map((c) => (
                <Link
                  key={c.label}
                  href={c.href}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-3 text-center text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-emerald-600 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                >
                  {c.label}
                </Link>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Hỗ trợ lọc V-Green, EVN, Tủ đổi pin &amp; Ô tô / Xe máy điện
            </span>
            <Link
              href="/stations"
              className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0"
            >
              <span>Mở bản đồ</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Widget 2: Mini EV vs Gas Calculator */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 dark:bg-teal-950/60 px-3 py-1 text-xs font-bold text-teal-700 dark:text-teal-300">
                <Calculator className="h-3.5 w-3.5" />
                Ước tính nhanh
              </span>
              <h2 className="mt-2.5 text-xl font-bold text-slate-900 dark:text-slate-50">
                Tiết kiệm khi chuyển sang xe điện
              </h2>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setVehicleMode("CAR")}
                className={`rounded-lg px-3 py-1.5 transition-colors ${
                  vehicleMode === "CAR"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Ô tô điện
              </button>
              <button
                type="button"
                onClick={() => setVehicleMode("SCOOTER")}
                className={`rounded-lg px-3 py-1.5 transition-colors ${
                  vehicleMode === "SCOOTER"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Xe máy điện
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label
                htmlFor="home-daily-km"
                className="text-slate-600 dark:text-slate-300"
              >
                Quãng đường đi mỗi ngày
              </label>
              <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {dailyKm} km/ngày ({monthlyKm} km/tháng)
              </span>
            </div>
            <input
              id="home-daily-km"
              name="homeDailyKm"
              type="range"
              min={5}
              max={120}
              step={5}
              value={dailyKm}
              onChange={(e) => setDailyKm(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Tiền xăng / tháng
              </div>
              <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatVnd(gasCostMonth)}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Tiền điện / tháng
              </div>
              <div className="mt-1 text-base font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {formatVnd(evCostMonth)}
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 p-3.5">
              <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                Tiết kiệm / năm
              </div>
              <div className="mt-1 text-base font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                ~{formatVnd(yearlySavings)}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <BatteryCharging className="h-3.5 w-3.5 text-emerald-600" />
              Tham khảo giá xăng 23.000đ/L &amp; điện sạc 3.858đ/kWh
            </span>
            <Link
              href="/tools"
              className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0"
            >
              <span>Tính chi tiết</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
