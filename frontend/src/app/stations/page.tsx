"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  Navigation,
  X,
  LocateFixed,
  Map as MapIcon,
  List,
  Heart,
} from "lucide-react";
import {
  api,
  CrowdStatus,
  formatVnd,
  SourceType,
  Station,
  StatusReport,
  VehicleSupport,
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

function statusBadge(status: CrowdStatus) {
  switch (status) {
    case "AVAILABLE":
      return {
        label: "Còn trống",
        cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    case "BUSY":
      return {
        label: "Đang đông",
        cls: "bg-amber-50 text-amber-700 border-amber-200",
      };
    case "BROKEN":
      return {
        label: "Đang hỏng",
        cls: "bg-red-50 text-red-700 border-red-200",
      };
    default:
      return {
        label: "Chưa có báo cáo",
        cls: "bg-slate-100 text-slate-600 border-slate-200",
      };
  }
}

function sourceLabel(source: SourceType) {
  switch (source) {
    case "CHARGEHUB":
      return { text: "ChargeHub QR", cls: "bg-emerald-600 text-white" };
    case "VGREEN":
      return { text: "V-Green", cls: "bg-sky-600 text-white" };
    case "COMMUNITY":
      return { text: "Tài xế báo", cls: "bg-slate-800 text-white" };
    default:
      return { text: "Công cộng", cls: "bg-slate-600 text-white" };
  }
}

function vehicleLabel(v: VehicleSupport) {
  switch (v) {
    case "SCOOTER":
      return "Xe máy điện";
    case "CAR":
      return "Ô tô điện";
    default:
      return "Xe máy & Ô tô";
  }
}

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

  const [newName, setNewName] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newCity, setNewCity] = useState<"Hanoi" | "HCMC">("Hanoi");
  const [newVehicle, setNewVehicle] = useState<VehicleSupport>("SCOOTER");
  const [newLat, setNewLat] = useState("21.0285");
  const [newLng, setNewLng] = useState("105.8048");
  const [newAmenities, setNewAmenities] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("chargehub_favorites");
      if (raw) setFavoriteIds(JSON.parse(raw));
    } catch {
      // ignore
    }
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
    fetchStations();
  }, [fetchStations]);

  useEffect(() => {
    if (!selected) return;
    const selectedId = selected.id;
    if (selected.address.includes("(OpenStreetMap)")) {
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
  }, [selected?.id]);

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

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      showNotice("Trình duyệt không hỗ trợ lấy GPS");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNewLat(pos.coords.latitude.toFixed(6));
        setNewLng(pos.coords.longitude.toFixed(6));
        showNotice("Đã cập nhật tọa độ GPS hiện tại");
      },
      () => showNotice("Không lấy được quyền GPS")
    );
  };

  const handleAddStation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newAddress.trim()) return;
    const center = CITY_CENTERS[newCity];
    const lat = parseFloat(newLat) || center[0];
    const lng = parseFloat(newLng) || center[1];
    try {
      const created = await api.createStation({
        name: newName.trim(),
        address: newAddress.trim(),
        city: newCity,
        lat,
        lng,
        sourceType: "COMMUNITY",
        vehicleSupport: newVehicle,
        amenities: newAmenities.trim() || "Điểm mới do tài xế đóng góp",
      });
      setShowAddModal(false);
      setNewName("");
      setNewAddress("");
      setNewAmenities("");
      showNotice("Đã thêm trạm mới lên bản đồ");
      await fetchStations();
      setSelected(created);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Không thêm được trạm");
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
            <div className="p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        sourceLabel(selected.sourceType).cls
                      }`}
                    >
                      {sourceLabel(selected.sourceType).text}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-xs font-medium ${
                        statusBadge(selected.crowdStatus).cls
                      }`}
                    >
                      {statusBadge(selected.crowdStatus).label}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {vehicleLabel(selected.vehicleSupport)}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    {selected.name}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {selected.address}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(selected.id)}
                    aria-label="Lưu trạm yêu thích"
                    className={`rounded-lg p-1.5 ${
                      favoriteIds.includes(selected.id)
                        ? "text-rose-600 bg-rose-50"
                        : "text-slate-400 hover:bg-slate-100"
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favoriteIds.includes(selected.id) ? "fill-current" : ""
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Đóng chi tiết trạm"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <div>
                  <span className="text-slate-500">
                    {selected.sourceType === "CHARGEHUB"
                      ? "Giá sạc: "
                      : "Giá tham khảo: "}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatVnd(selected.pricePerKwhVnd)}/kWh
                  </span>
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  <span>Chỉ đường</span>
                </a>
              </div>

              {selected.amenities && (
                <p className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Tiện ích: </span>
                  {selected.amenities}
                </p>
              )}

              {selected.ports && selected.ports.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-900">
                    Ổ cắm khả dụng ({selected.ports.length} ổ)
                  </h3>
                  <div className="grid grid-cols-1 gap-2">
                    {selected.ports.map((p) => {
                      const idle = p.status === "IDLE";
                      return (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                        >
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {p.label}
                            </div>
                            <div className="text-xs text-slate-500">
                              Mã: {p.portCode} •{" "}
                              {p.status === "IDLE"
                                ? "Đang trống"
                                : p.status === "CHARGING"
                                  ? `Đang sạc (${p.currentWatts.toFixed(0)}W)`
                                  : p.status === "FAULT"
                                    ? "Lỗi an toàn"
                                    : "Bảo trì"}
                            </div>
                          </div>
                          <Link
                            href={`/charge/${p.portCode}`}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                              idle
                                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            {idle ? "Sạc ngay" : "Xem"}
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 p-3 space-y-2.5">
                <div className="text-xs font-bold text-slate-900">
                  Báo cáo tình trạng thực tế (1 chạm)
                </div>
                <input
                  id="report-note"
                  name="reportNote"
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder="Ghi chú nhanh (VD: Xếp hàng 4 xe, trụ 2 lỗi)..."
                  aria-label="Ghi chú tình trạng trạm"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
                />
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleReportStatus("AVAILABLE")}
                    className="flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Trống</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReportStatus("BUSY")}
                    className="flex items-center justify-center gap-1 rounded-lg border border-amber-200 bg-amber-50 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Đang đông</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReportStatus("BROKEN")}
                    className="flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Bị hỏng</span>
                  </button>
                </div>

                {reports.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Cập nhật gần đây từ tài xế
                    </div>
                    {reports.slice(0, 3).map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between text-xs text-slate-600"
                      >
                        <span>
                          • {statusBadge(r.reportedStatus).label}
                          {r.note ? `: ${r.note}` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Xem danh sách ({displayedStations.length} điểm trong vùng xem)
              </button>
            </div>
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
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-station-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onSubmit={handleAddStation}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3
                id="add-station-title"
                className="text-base font-bold text-slate-900"
              >
                Báo trạm sạc mới mở
              </h3>
              <button
                type="button"
                aria-label="Đóng hộp thoại"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label
                htmlFor="new-station-name"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Tên điểm sạc / Quán
              </label>
              <input
                id="new-station-name"
                name="name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="VD: Trạm V-Green mới mở ngõ 12..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label
                htmlFor="new-station-address"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Địa chỉ
              </label>
              <input
                id="new-station-address"
                name="address"
                required
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="Số nhà, tên đường, quận..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="new-station-city"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Thành phố
                </label>
                <select
                  id="new-station-city"
                  name="city"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value as "Hanoi" | "HCMC")}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                >
                  <option value="Hanoi">Hà Nội</option>
                  <option value="HCMC">TP.HCM</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="new-station-vehicle"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Loại xe hỗ trợ
                </label>
                <select
                  id="new-station-vehicle"
                  name="vehicleSupport"
                  value={newVehicle}
                  onChange={(e) =>
                    setNewVehicle(e.target.value as VehicleSupport)
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                >
                  <option value="SCOOTER">Xe máy điện</option>
                  <option value="CAR">Ô tô điện</option>
                  <option value="BOTH">Cả hai</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="new-station-lat"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Vĩ độ (Lat)
                </label>
                <input
                  id="new-station-lat"
                  name="lat"
                  value={newLat}
                  onChange={(e) => setNewLat(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="new-station-lng"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Kinh độ (Lng)
                </label>
                <input
                  id="new-station-lng"
                  name="lng"
                  value={newLng}
                  onChange={(e) => setNewLng(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleUseCurrentGps}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>Lấy tọa độ GPS hiện tại</span>
            </button>
            <div>
              <label
                htmlFor="new-station-amenities"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Ghi chú (số trụ, giá điện/gửi xe...)
              </label>
              <input
                id="new-station-amenities"
                name="amenities"
                value={newAmenities}
                onChange={(e) => setNewAmenities(e.target.value)}
                placeholder="VD: 2 trụ sạc nhanh, có chỗ ngồi mát"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Đăng lên bản đồ
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
