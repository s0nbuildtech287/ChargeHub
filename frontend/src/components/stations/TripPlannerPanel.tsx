"use client";

import { useEffect, useState } from "react";
import {
  BatteryCharging,
  Car,
  Compass,
  MapPin,
  Route as RouteIcon,
  Sparkles,
  X,
} from "lucide-react";
import { api, CorridorTripResult, EvModel } from "@/lib/api";

interface TripPlannerPanelProps {
  userLocation: { lat: number; lng: number } | null;
  onTripPlanned: (result: CorridorTripResult) => void;
  onSelectStop: (stationId: number) => void;
  onClose: () => void;
}

export function TripPlannerPanel({
  userLocation,
  onTripPlanned,
  onSelectStop,
  onClose,
}: TripPlannerPanelProps) {
  const [fromText, setFromText] = useState(
    userLocation ? "Vị trí hiện tại" : "Hà Nội"
  );
  const [toText, setToText] = useState("Hải Phòng");
  const [mode, setMode] = useState<"CAR" | "SCOOTER">("CAR");
  const [corridorKm, setCorridorKm] = useState<number>(3);
  const [vehicles, setVehicles] = useState<EvModel[]>([]);
  const [vehicleSlug, setVehicleSlug] = useState<string>("vf-5");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CorridorTripResult | null>(null);

  useEffect(() => {
    api
      .listVehicles({ brandSlug: "vinfast" })
      .then((list) => setVehicles(list))
      .catch(() => {});
  }, []);

  const filteredVehicles = vehicles.filter((v) => v.vehicleType === mode);

  const handlePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toText.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const useCurrentGps =
        userLocation &&
        (fromText.trim().toLowerCase() === "vị trí hiện tại" ||
          !fromText.trim());
      const res = await api.planCorridorTrip({
        from: useCurrentGps ? "Vị trí hiện tại" : fromText.trim(),
        to: toText.trim(),
        fromLat: useCurrentGps ? userLocation.lat : undefined,
        fromLng: useCurrentGps ? userLocation.lng : undefined,
        mode,
        corridorKm,
        vehicleSlug,
      });
      setResult(res);
      onTripPlanned(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không tính được hành trình, vui lòng kiểm tra lại tên địa điểm."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-3.5 space-y-3 border-b border-slate-200 dark:border-slate-800 bg-emerald-50/40 dark:bg-slate-900/80">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
          <RouteIcon className="w-4 h-4" />
          <span>Tìm trạm dọc hành trình A → B</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng lập hành trình"
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handlePlan} className="space-y-2 text-xs">
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={fromText}
            onChange={(e) => setFromText(e.target.value)}
            placeholder="Điểm đi (VD: Hà Nội)"
            aria-label="Điểm xuất phát"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
          />
          <input
            type="text"
            required
            value={toText}
            onChange={(e) => setToText(e.target.value)}
            placeholder="Điểm đến (VD: Đà Nẵng)"
            aria-label="Điểm đến"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
          />
        </div>

        <div className="grid grid-cols-[96px_1fr_72px] gap-1.5">
          <select
            value={mode}
            onChange={(e) => {
              const nextMode = e.target.value as "CAR" | "SCOOTER";
              setMode(nextMode);
              setVehicleSlug(nextMode === "CAR" ? "vf-5" : "vinfast-evo-grand");
            }}
            aria-label="Loại phương tiện"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 font-semibold text-slate-800 dark:text-slate-100"
          >
            <option value="CAR">Ô tô</option>
            <option value="SCOOTER">Xe máy</option>
          </select>

          <select
            value={vehicleSlug}
            onChange={(e) => setVehicleSlug(e.target.value)}
            aria-label="Chọn dòng xe VinFast"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 font-semibold text-slate-800 dark:text-slate-100 truncate"
          >
            {filteredVehicles.length > 0 ? (
              filteredVehicles.map((v) => {
                const maxR = Math.max(0, ...(v.variants || []).map((vr) => vr.rangeKm));
                return (
                  <option key={v.slug} value={v.slug}>
                    {v.name} {maxR > 0 ? `(${maxR}km)` : ""}
                  </option>
                );
              })
            ) : (
              <option value={mode === "CAR" ? "vf-5" : "vinfast-evo-grand"}>
                {mode === "CAR" ? "VinFast VF 5 (326km)" : "VinFast Evo Grand"}
              </option>
            )}
          </select>

          <select
            value={corridorKm}
            onChange={(e) => setCorridorKm(Number(e.target.value))}
            aria-label="Bán kính dọc đường"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 py-1.5 font-semibold text-slate-800 dark:text-slate-100"
          >
            <option value={2}>±2km</option>
            <option value={3}>±3km</option>
            <option value={5}>±5km</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2 font-bold text-white transition-colors disabled:opacity-50"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>{loading ? "Đang tính hành trình..." : "Tìm tuyến & Trạm sạc dọc đường"}</span>
        </button>
      </form>

      {error && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {result && (
        <div className="space-y-2 pt-1">
          <div className="rounded-xl bg-white dark:bg-slate-950 border border-emerald-200 dark:border-emerald-800 p-2.5 text-xs space-y-1">
            <div className="flex items-center justify-between font-bold text-slate-900 dark:text-slate-50">
              <span className="inline-flex items-center gap-1">
                <Car className="w-3.5 h-3.5 text-emerald-600" />
                {result.route.distanceKm} km · ~{result.route.durationMinutes} phút
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                {result.stops.length} trạm dọc tuyến
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Xe: <strong>{result.vehicleName}</strong> (tầm pin ~{result.vehicleRangeKm} km)
            </div>
          </div>

          {result.stops.length > 0 && (
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {result.stops.slice(0, 12).map((st) => (
                <button
                  key={st.station.id}
                  type="button"
                  onClick={() => onSelectStop(st.station.id)}
                  className={`w-full text-left rounded-xl border px-2.5 py-2 text-xs transition-colors ${
                    st.recommended
                      ? "border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/50"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-emerald-400"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {st.station.name}
                    </span>
                    {st.recommended && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                        <Sparkles className="w-2.5 h-2.5" />
                        Nên dừng
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    <span className="truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                      Km {st.distanceAlongRouteKm} · lệch {st.distanceToRouteKm} km
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
                      <BatteryCharging className="w-3 h-3" />
                      Xem
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
