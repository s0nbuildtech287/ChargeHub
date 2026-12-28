"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Zap,
  Plus,
  RefreshCw,
  X,
  Map as MapIcon,
  List,
  Heart,
} from "lucide-react";
import { ReportStationModal } from "@/components/stations/ReportStationModal";
import { StationDetailPanel } from "@/components/stations/StationDetailPanel";
import {
  sourceLabel,
  statusBadge,
  vehicleLabel,
} from "@/components/stations/stationBadges";
import {
  api,
  CrowdStatus,
  formatVnd,
  Station,
  StatusReport,
} from "@/lib/api";

const StationMap = dynamic(() => import("@/components/StationMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-100 text-sm text-slate-500">
      Đang tải bản đồ trạm sạc...
    </div>
  ),
});

const CITY_CENTERS: Record<string, [number, number]> = {
  Hanoi: [21.0245, 105.8125],
  HCMC: [10.7865, 106.695],
  ALL: [16.05, 107.8],
};

export default function StationsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center text-sm text-slate-500">
          Đang tải bản đồ trạm sạc...
        </div>
      }
    >
      <StationsContent />
    </Suspense>
  );
}

function StationsContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const initialVehicle = searchParams.get("vehicle") || "ALL";
  const initialSource = searchParams.get("source") || "ALL";

  const [city, setCity] = useState<"Hanoi" | "HCMC" | "ALL">("Hanoi");
  const [sourceFilter, setSourceFilter] = useState<string>(initialSource);
  const [vehicleFilter, setVehicleFilter] = useState<string>(initialVehicle);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [query, setQuery] = useState(initialQ);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQ);
  const [viewportBounds, setViewportBounds] = useState<{
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  } | null>(null);

  const [stations, setStations] = useState<Station[]>([]);
  const [visibleLimit, setVisibleLimit] = useState(40);
  const [selected, setSelected] = useState<Station | null>(null);
  const [searchFly, setSearchFly] = useState<{
    center: [number, number];
    zoom: number;
  } | null>(null);
  const [mobileTab, setMobileTab] = useState<"map" | "list">("map");
  const [reports, setReports] = useState<StatusReport[]>([]);
  const [reportNote, setReportNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [syncingOsm, setSyncingOsm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const raw = localStorage.getItem("chargehub_favorites");
        if (raw) setFavoriteIds(JSON.parse(raw));
      } catch {
        // ignore
      }
    });
  }, []);

  const toggleFavorite = (id: number) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      localStorage.setItem("chargehub_favorites", JSON.stringify(next));
      return next;
    });
  };

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!showAddModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowAddModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showAddModal]);

  const fetchStations = useCallback(async () => {
    setLoading(true);
    try {
      let data: Station[];
      if (debouncedQuery) {
        data = await api.listStations({
          city: "ALL",
          sourceType: sourceFilter,
          vehicleSupport: vehicleFilter,
          q: debouncedQuery,
        });
        if (data.length > 0) {
          setSearchFly({ center: [data[0].lat, data[0].lng], zoom: 12 });
        } else {
          setSearchFly(null);
        }
      } else if (viewportBounds) {
        data = await api.listStationsViewport({
          ...viewportBounds,
          sourceType: sourceFilter,
          vehicleSupport: vehicleFilter,
          limit: 450,
        });
        setSearchFly(null);
      } else {
        data = await api.listStations({
          city,
          sourceType: sourceFilter,
          vehicleSupport: vehicleFilter,
        });
        setSearchFly(null);
      }
      setStations(data);
      setVisibleLimit(40);
      setSelected((prev) =>
        prev && data.some((s) => s.id === prev.id) ? prev : null
      );
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Không tải được danh sách trạm"
      );
    } finally {
      setLoading(false);
    }
  }, [city, sourceFilter, vehicleFilter, debouncedQuery, viewportBounds]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchStations();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchStations]);

  const selectedId = selected?.id ?? null;
  const selectedIsOsm = selected?.address.includes("(OpenStreetMap)") ?? false;

  useEffect(() => {
    if (!selectedId) return;
    if (selectedIsOsm) {
      api
        .getStation(selectedId)
        .then((resolved) => {
          setSelected((prev) =>
            prev && prev.id === selectedId ? resolved : prev
          );
          setStations((prev) =>
            prev.map((s) => (s.id === selectedId ? resolved : s))
          );
        })
        .catch(() => {});
    }
    api
      .getReports(selectedId)
      .then(setReports)
      .catch(() => setReports([]));
  }, [selectedId, selectedIsOsm]);

  const displayedStations = useMemo(
    () =>
      onlyFavorites
        ? stations.filter((s) => favoriteIds.includes(s.id))
        : stations,
    [stations, onlyFavorites, favoriteIds]
  );

  const visibleStations = useMemo(
    () => displayedStations.slice(0, visibleLimit),
    [displayedStations, visibleLimit]
  );

  const handleReportStatus = async (status: CrowdStatus) => {
    if (!selected) return;
    try {
      await api.submitReport(selected.id, {
        status,
        note: reportNote.trim() || undefined,
      });
      setReportNote("");
      showNotice("Đã cập nhật trạng thái trạm cho cộng đồng");
      await fetchStations();
      const refreshed = await api.getStation(selected.id);
      setSelected(refreshed);
      const r = await api.getReports(refreshed.id);
      setReports(r);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Gửi báo cáo thất bại");
    }
  };

  const handleSyncOsm = async () => {
    setSyncingOsm(true);
    try {
      const res = await api.syncOsm();
      showNotice(`Đã đồng bộ thêm ${res.added} trạm mới từ OpenStreetMap`);
      await fetchStations();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Đồng bộ OSM thất bại");
    } finally {
      setSyncingOsm(false);
    }
  };

  const mapCenter = useMemo(
    () => (searchFly ? searchFly.center : CITY_CENTERS[city]),
    [searchFly, city]
  );
  const mapZoom = searchFly ? searchFly.zoom : city === "ALL" ? 6 : 13;

  return (
    <main className="relative flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden pb-12 md:pb-0 lg:flex-row">
      {toast && (
        <div
          role="status"
          className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg md:bottom-5"
        >
          {toast}
        </div>
      )}

      {/* Mobile Map/List Toggle Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2 lg:hidden">
        <span className="text-xs font-semibold text-slate-600 tabular-nums">
          {displayedStations.length} điểm trong vùng xem
        </span>
        <div className="flex rounded-lg bg-slate-100 p-0.5">
          <button
            type="button"
            onClick={() => setMobileTab("map")}
            className={`flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold ${
              mobileTab === "map"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>Bản đồ</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("list")}
            className={`flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold ${
              mobileTab === "list"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Danh sách</span>
          </button>
        </div>
      </div>

      {/* Left / Bottom List & Station Detail Panel */}
      <section
        className={`order-2 flex w-full flex-col border-t border-slate-200 bg-white lg:order-1 lg:flex lg:h-full lg:w-[430px] lg:border-r lg:border-t-0 ${
          mobileTab === "list"
            ? "flex-1 min-h-0"
            : selected
              ? "h-[50vh]"
              : "hidden"
        }`}
      >
        <div className="border-b border-slate-200 p-3 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="station-search"
                name="stationSearch"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tỉnh, đường, trạm V-Green..."
                aria-label="Tìm kiếm trạm sạc"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              aria-label="Báo trạm mới"
              className="flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>Báo trạm</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["Hanoi", "HCMC", "ALL"] as const).map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => {
                  setCity(c);
                  setQuery("");
                  setSelected(null);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  city === c
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {c === "Hanoi"
                  ? "Hà Nội"
                  : c === "HCMC"
                    ? "TP.HCM"
                    : "Toàn quốc"}
              </button>
            ))}

            <span className="mx-1 h-4 w-px bg-slate-200" />

            {[
              { id: "ALL", label: "Tất cả" },
              { id: "CHARGEHUB", label: "ChargeHub QR" },
              { id: "VGREEN", label: "V-Green" },
            ].map((f) => (
              <button
                type="button"
                key={f.id}
                onClick={() => setSourceFilter(f.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  sourceFilter === f.id
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}

            <button
              type="button"
              onClick={handleSyncOsm}
              disabled={syncingOsm}
              aria-label="Đồng bộ trạm từ OpenStreetMap"
              className="ml-auto flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncingOsm ? "animate-spin" : ""}`}
              />
              <span>OSM</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "ALL", label: "Tất cả xe" },
              { id: "SCOOTER", label: "Xe máy điện" },
              { id: "CAR", label: "Ô tô điện" },
            ].map((v) => (
              <button
                type="button"
                key={v.id}
                onClick={() => setVehicleFilter(v.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  vehicleFilter === v.id
                    ? "bg-slate-800 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {v.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`ml-auto inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                onlyFavorites
                  ? "bg-rose-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Heart className="h-3 w-3" />
              <span>Đã lưu ({favoriteIds.length})</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {selected ? (
            <StationDetailPanel
              station={selected}
              reports={reports}
              isFavorite={favoriteIds.includes(selected.id)}
              totalDisplayed={displayedStations.length}
              reportNote={reportNote}
              onReportNoteChange={setReportNote}
              onReportStatus={handleReportStatus}
              onToggleFavorite={toggleFavorite}
              onClose={() => setSelected(null)}
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {loading ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Đang tải dữ liệu trạm sạc...
                </div>
              ) : displayedStations.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <div className="text-sm font-medium text-slate-700">
                    Không có trạm sạc phù hợp bộ lọc trong vùng xem này.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSourceFilter("ALL");
                      setVehicleFilter("ALL");
                      setOnlyFavorites(false);
                      setQuery("");
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              ) : (
                <>
                  {visibleStations.map((st) => {
                    const badge = statusBadge(st.crowdStatus);
                    const src = sourceLabel(st.sourceType);
                    return (
                      <button
                        type="button"
                        key={st.id}
                        onClick={() => setSelected(st)}
                        className="flex w-full items-start justify-between gap-3 p-3.5 text-left hover:bg-slate-50"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${src.cls}`}
                            >
                              {src.text}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-slate-900">
                            {st.name}
                          </div>
                          <div className="text-xs text-slate-500 line-clamp-1">
                            {st.address}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500">
                            {vehicleLabel(st.vehicleSupport)}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-bold text-slate-900 tabular-nums">
                            {formatVnd(st.pricePerKwhVnd)}/kWh
                          </div>
                          {st.ports.length > 0 && (
                            <div className="mt-1 flex items-center justify-end gap-1 text-[11px] font-medium text-emerald-700">
                              <Zap className="h-3 w-3" />
                              <span>{st.ports.length} ổ QR</span>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                  {displayedStations.length > visibleLimit && (
                    <div className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleLimit((n) => n + 40)}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Xem thêm ({displayedStations.length - visibleLimit} điểm
                        còn lại)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Map Canvas */}
      <section
        className={`order-1 flex-1 lg:order-2 lg:block lg:h-full ${
          mobileTab === "map" ? (selected ? "h-[40vh]" : "block h-full") : "hidden"
        }`}
      >
        <StationMap
          stations={displayedStations}
          selectedStation={selected}
          cityCenter={mapCenter}
          cityZoom={mapZoom}
          onSelect={(st) => setSelected(st)}
          onBoundsChange={(b) => setViewportBounds(b)}
        />
      </section>

      {/* Modal Report New Station */}
      {showAddModal && (
        <ReportStationModal
          onClose={() => setShowAddModal(false)}
          onNotify={showNotice}
          onCreated={async (created) => {
            setShowAddModal(false);
            showNotice("Đã thêm trạm mới lên bản đồ");
            await fetchStations();
            setSelected(created);
          }}
        />
      )}
    </main>
  );
}
