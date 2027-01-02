"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  X,
  Map as MapIcon,
  List,
  Heart,
  LocateFixed,
  Navigation,
  Share2,
  QrCode,
  AlertCircle,
  ChevronDown,
  BatteryCharging,
  MapPin,
  Route as RouteIcon,
} from "lucide-react";
import { ReportStationModal } from "@/components/stations/ReportStationModal";
import { StationDetailPanel } from "@/components/stations/StationDetailPanel";
import { TripPlannerPanel } from "@/components/stations/TripPlannerPanel";
import {
  estimateCurrentStep,
  haversineKm,
  pointToPolylineMetrics,
} from "@/lib/geoUtils";
import {
  ParsedVoiceIntent,
  speakVietnamese,
  VoiceSearchButton,
} from "@/components/stations/VoiceSearchButton";
import { useAuth } from "@/components/AuthProvider";
import {
  facilityBadge,
  formatStationAddress,
  formatStationTitle,
  hasQrPayment,
  isBatterySwapStation,
  operatorBadge,
  statusBadge,
} from "@/components/stations/stationBadges";
import {
  api,
  CrowdStatus,
  formatVnd,
  RouteResponse,
  Station,
  StationReviewItem,
  StatusReport,
} from "@/lib/api";

const StationMap = dynamic(() => import("@/components/StationMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-100 dark:bg-slate-900 text-sm text-slate-500">
      Đang tải bản đồ trạm sạc...
    </div>
  ),
});

const CITY_CENTERS: Record<string, [number, number]> = {
  Hanoi: [21.0245, 105.8125],
  HCMC: [10.7865, 106.695],
  "Da Nang": [16.0544, 108.2022],
  "Hai Phong": [20.8449, 106.6881],
  "Can Tho": [10.0452, 105.7469],
  "Nam Dinh": [20.4388, 106.1621],
  ALL: [16.05, 107.8],
};

const CITY_OPTIONS = [
  { id: "Hanoi", label: "Hà Nội" },
  { id: "HCMC", label: "TP.HCM" },
  { id: "Da Nang", label: "Đà Nẵng" },
  { id: "Hai Phong", label: "Hải Phòng" },
  { id: "Can Tho", label: "Cần Thơ" },
  { id: "Nam Dinh", label: "Nam Định" },
  { id: "ALL", label: "Toàn quốc" },
];

const RADIUS_OPTIONS = [1, 3, 5, 10];

export default function StationsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center text-sm text-slate-500">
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
  const initialCity = searchParams.get("city") || "Hanoi";
  const initialNearby = searchParams.get("nearby") === "1";

  const { user, favoriteIds, toggleFavorite: authToggleFavorite, requireAuth } =
    useAuth();

  const [city, setCity] = useState<string>(
    CITY_CENTERS[initialCity] ? initialCity : "Hanoi"
  );
  const [serviceFilter, setServiceFilter] = useState<string>(
    initialVehicle === "SCOOTER" ? "CHARGING_SCOOTER" : "CHARGING_CAR"
  );
  const [scooterSourceFilter, setScooterSourceFilter] = useState<string>("PRIVATE");
  const vehicleFilter =
    serviceFilter === "CHARGING_CAR"
      ? "CAR"
      : "SCOOTER";
  const facilityFilter =
    serviceFilter === "BATTERY_SWAP" ? "BATTERY_SWAP" : "CHARGING";
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [query, setQuery] = useState(initialQ);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQ);
  const [viewportBounds, setViewportBounds] = useState<{
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  } | null>(null);

  // Nearby mode
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [navGpsLocation, setNavGpsLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [fetchVersion, setFetchVersion] = useState(0);
  const [showTripPlanner, setShowTripPlanner] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [navHud, setNavHud] = useState<{
    instruction: string;
    metersToTurn: number;
    remainingKm: number;
    offRoute: boolean;
  } | null>(null);
  const lastRerouteRef = useRef(0);
  const lastSpokenStepRef = useRef(-1);
  const corridorActiveRef = useRef(false);
  const pendingVoiceRef = useRef<ParsedVoiceIntent | null>(null);
  const awaitingVoiceFetchRef = useRef(false);

  const [stations, setStations] = useState<Station[]>([]);
  const [visibleLimit, setVisibleLimit] = useState(40);
  const [selected, setSelected] = useState<Station | null>(null);
  const [searchFly, setSearchFly] = useState<{
    center: [number, number];
    zoom: number;
  } | null>(null);
  const [mobileTab, setMobileTab] = useState<"map" | "list">("map");
  const [reports, setReports] = useState<StatusReport[]>([]);
  const [reviews, setReviews] = useState<StationReviewItem[]>([]);
  const [reportNote, setReportNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeRoute, setActiveRoute] = useState<RouteResponse | null>(null);
  const [routeTarget, setRouteTarget] = useState<Station | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const debouncedQueryRef = useRef(debouncedQuery);
  const userLocationRef = useRef(userLocation);
  useEffect(() => {
    debouncedQueryRef.current = debouncedQuery;
    userLocationRef.current = userLocation;
  }, [debouncedQuery, userLocation]);

  const showNotice = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  const requestNearbyLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setNearbyError(
        "Trình duyệt không hỗ trợ định vị. Hãy chọn Tỉnh/Thành hoặc nhập địa chỉ ở ô tìm kiếm."
      );
      return;
    }
    setLocating(true);
    setNearbyError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserLocation(loc);
        setQuery("");
        setDebouncedQuery("");
        setSearchFly({ center: [loc.lat, loc.lng], zoom: 13 });
        setLocating(false);
      },
      () => {
        setNearbyError(
          "Chưa cấp quyền vị trí. Bạn có thể chọn Tỉnh/Thành hoặc nhập tên đường ở trên để tìm trạm."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    if (initialNearby) {
      const t = setTimeout(() => requestNearbyLocation(), 100);
      return () => clearTimeout(t);
    }
  }, [initialNearby, requestNearbyLocation]);

  const toggleFavorite = (id: number) => {
    void authToggleFavorite(id).then((saved) => {
      if (saved === true) showNotice("Đã lưu trạm vào tài khoản");
      else if (saved === false) showNotice("Đã bỏ lưu trạm");
    });
  };

  const handleShareStation = async (st: Station) => {
    const shareUrl = `${window.location.origin}/stations?q=${encodeURIComponent(st.name)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showNotice("Đã sao chép liên kết trạm sạc");
    } catch {
      showNotice(`Tọa độ trạm: ${st.lat.toFixed(5)}, ${st.lng.toFixed(5)}`);
    }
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
      const effectiveOperator =
        serviceFilter === "CHARGING_CAR"
          ? "VGREEN"
          : serviceFilter === "CHARGING_SCOOTER" && scooterSourceFilter === "VINFAST"
            ? "VGREEN"
            : serviceFilter === "CHARGING_SCOOTER" && scooterSourceFilter === "PRIVATE"
              ? "OTHER"
              : "ALL";
      let data: Station[];
      if (userLocation && !debouncedQuery) {
        data = await api.listNearbyStations({
          lat: userLocation.lat,
          lng: userLocation.lng,
          radius: radiusKm,
          operator: effectiveOperator,
          vehicleSupport: vehicleFilter,
          limit: 120,
        });
      } else if (debouncedQuery) {
        data = await api.listStations({
          city: "ALL",
          vehicleSupport: vehicleFilter,
          q: debouncedQuery,
        });
        if (effectiveOperator === "VGREEN") {
          data = data.filter(
            (s) => s.sourceType === "VGREEN" || isBatterySwapStation(s)
          );
        }
        if (data.length > 0) {
          const nextLat = data[0].lat;
          const nextLng = data[0].lng;
          setSearchFly((prev) =>
            prev &&
            Math.abs(prev.center[0] - nextLat) < 0.0001 &&
            Math.abs(prev.center[1] - nextLng) < 0.0001 &&
            prev.zoom === 12
              ? prev
              : { center: [nextLat, nextLng], zoom: 12 }
          );
        } else {
          setSearchFly(null);
        }
      } else if (
        viewportBounds &&
        facilityFilter !== "BATTERY_SWAP" &&
        !(serviceFilter === "CHARGING_SCOOTER" && scooterSourceFilter === "PRIVATE")
      ) {
        data = await api.listStationsViewport({
          ...viewportBounds,
          operator: effectiveOperator,
          vehicleSupport: vehicleFilter,
          limit: 450,
        });
        setSearchFly(null);
      } else {
        data = await api.listStations({
          city: city === "ALL" ? "ALL" : city,
          vehicleSupport: vehicleFilter,
        });
        if (effectiveOperator === "VGREEN") {
          data = data.filter(
            (s) => s.sourceType === "VGREEN" || isBatterySwapStation(s)
          );
        }
        setSearchFly(null);
      }
      setStations(data);
      setVisibleLimit(40);
      setSelected((prev) =>
        prev && data.some((s) => s.id === prev.id) ? prev : null
      );
      if (awaitingVoiceFetchRef.current) {
        awaitingVoiceFetchRef.current = false;
        setFetchVersion((v) => v + 1);
      }
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Không tải được danh sách trạm"
      );
    } finally {
      setLoading(false);
    }
  }, [
    city,
    serviceFilter,
    scooterSourceFilter,
    facilityFilter,
    vehicleFilter,
    debouncedQuery,
    viewportBounds,
    userLocation,
    radiusKm,
    showNotice,
  ]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchStations();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchStations]);

  const selectedId = selected?.id ?? null;

  useEffect(() => {
    if (!selectedId) return;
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
    api
      .getReports(selectedId)
      .then(setReports)
      .catch(() => setReports([]));
    api
      .getReviews(selectedId)
      .then(setReviews)
      .catch(() => setReviews([]));
  }, [selectedId]);

  const effectiveFavorites = Boolean(user) && onlyFavorites;

  const displayedStations = useMemo(
    () =>
      stations.filter((s) => {
        if (effectiveFavorites && !favoriteIds.includes(s.id)) return false;
        if (
          serviceFilter === "CHARGING_SCOOTER" &&
          scooterSourceFilter === "PRIVATE" &&
          s.sourceType !== "COMMUNITY" &&
          s.sourceType !== "CHARGEHUB"
        ) {
          return false;
        }
        if (facilityFilter === "BATTERY_SWAP") return isBatterySwapStation(s);
        if (facilityFilter === "CHARGING") return !isBatterySwapStation(s);
        return true;
      }),
    [stations, effectiveFavorites, favoriteIds, facilityFilter, serviceFilter, scooterSourceFilter]
  );

  const visibleStations = useMemo(
    () => displayedStations.slice(0, visibleLimit),
    [displayedStations, visibleLimit]
  );

  const handleMarkerSelect = (st: Station) => {
    setSelected(st);
    setActiveRoute(null);
    setMobileTab("list");
    setTimeout(() => {
      cardRefs.current[st.id]?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }, 50);
  };

  const handleRequestRoute = useCallback(
    async (target: Station, mode: "CAR" | "SCOOTER") => {
      setMobileTab("map");
      setRouteTarget(target);
      setRouteLoading(true);
      const fetchWithOrigin = async (fromLat: number, fromLng: number) => {
        try {
          const res = await api.getRoute({
            fromLat,
            fromLng,
            toLat: target.lat,
            toLng: target.lng,
            mode,
          });
          setActiveRoute(res);
        } catch (err) {
          showNotice(
            err instanceof Error ? err.message : "Không thể tính tuyến đường"
          );
        } finally {
          setRouteLoading(false);
        }
      };

      if (userLocation) {
        await fetchWithOrigin(userLocation.lat, userLocation.lng);
        return;
      }

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setUserLocation(loc);
            void fetchWithOrigin(loc.lat, loc.lng);
          },
          () => {
            const fallback = CITY_CENTERS[city] || CITY_CENTERS.Hanoi;
            showNotice("Chưa có quyền GPS — đang tính đường từ trung tâm khu vực");
            void fetchWithOrigin(fallback[0], fallback[1]);
          },
          { enableHighAccuracy: true, timeout: 6000 }
        );
      } else {
        const fallback = CITY_CENTERS[city] || CITY_CENTERS.Hanoi;
        void fetchWithOrigin(fallback[0], fallback[1]);
      }
    },
    [userLocation, city, showNotice]
  );

  const handleVoiceCommand = useCallback(
    (intent: ParsedVoiceIntent) => {
      pendingVoiceRef.current = intent;
      awaitingVoiceFetchRef.current = true;
      if (intent.serviceFilter) {
        setServiceFilter(intent.serviceFilter);
      }
      if (intent.radiusKm) {
        setRadiusKm(intent.radiusKm);
      }
      if (intent.city) {
        setCity(intent.city);
      }
      if (intent.nearby) {
        setQuery("");
        setDebouncedQuery("");
        setViewportBounds(null);
        requestNearbyLocation();
      } else if (intent.query) {
        setUserLocation(null);
        setNearbyError(null);
        setViewportBounds(null);
        setQuery(intent.query);
        setDebouncedQuery(intent.query);
      } else if (intent.city) {
        setUserLocation(null);
        setNearbyError(null);
        setViewportBounds(null);
        setQuery("");
        setDebouncedQuery("");
      } else {
        awaitingVoiceFetchRef.current = false;
        setFetchVersion((v) => v + 1);
      }
    },
    [requestNearbyLocation]
  );

  useEffect(() => {
    if (fetchVersion === 0 || !pendingVoiceRef.current) return;
    const intent = pendingVoiceRef.current;
    pendingVoiceRef.current = null;

    const timer = setTimeout(() => {
      const list = displayedStations;
      if (list.length === 0) {
        const msg = "Không tìm thấy trạm phù hợp với yêu cầu giọng nói.";
        showNotice(msg);
        if (!voiceMuted) speakVietnamese(msg);
        return;
      }

      const top = list[0];
      setSelected(top);
      if (intent.autoRoute) {
        void handleRequestRoute(
          top,
          vehicleFilter === "SCOOTER" ? "SCOOTER" : "CAR"
        );
      }

      const title = formatStationTitle(top);
      const distPart =
        typeof top.distanceKm === "number"
          ? `, cách bạn ${top.distanceKm.toFixed(1)} ki lô mét`
          : "";
      const msg = `Có ${list.length} trạm phù hợp. Gần nhất là ${title}${distPart}.`;
      showNotice(msg);
      if (!voiceMuted) speakVietnamese(msg);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchVersion, displayedStations, voiceMuted, vehicleFilter, handleRequestRoute, showNotice]);

  useEffect(() => {
    const dest = selected || routeTarget;
    if (!navigating || !activeRoute || !dest) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      const t = setTimeout(() => {
        showNotice("Thiết bị không hỗ trợ GPS liên tục.");
        setNavigating(false);
      }, 0);
      return () => clearTimeout(t);
    }

    lastSpokenStepRef.current = 0;
    const initTimer = setTimeout(() => {
      const firstStep = activeRoute.steps?.[0];
      const nextStep = activeRoute.steps?.[1];
      if (firstStep) {
        const displayInst = nextStep
          ? `${firstStep.instruction} Sau đó: ${nextStep.instruction}`
          : firstStep.instruction;
        setNavHud({
          instruction: displayInst,
          metersToTurn: Math.round((firstStep.distanceKm || 0) * 1000),
          remainingKm: activeRoute.distanceKm,
          offRoute: false,
        });
        if (!voiceMuted) {
          speakVietnamese(`Bắt đầu dẫn đường. ${displayInst}`);
        }
      }
    }, 0);

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        // Update only navGpsLocation so the left station list does NOT re-fetch or lag!
        setNavGpsLocation({ lat, lng });
        setSearchFly({ center: [lat, lng], zoom: 16 });

        const distDestKm = haversineKm(lat, lng, dest.lat, dest.lng);
        if (distDestKm < 0.06) {
          if (!voiceMuted) speakVietnamese("Bạn đã đến trạm sạc đích.");
          showNotice("Bạn đã đến trạm sạc đích!");
          setNavigating(false);
          setNavHud(null);
          setNavGpsLocation(null);
          return;
        }

        const metrics = pointToPolylineMetrics(lat, lng, activeRoute.coordinates);
        const isOffRoute = metrics.distanceMeters > 85;
        if (isOffRoute && Date.now() - lastRerouteRef.current > 10000) {
          lastRerouteRef.current = Date.now();
          if (!voiceMuted) {
            speakVietnamese("Bạn đang đi lệch tuyến, đang tính lại đường đi.");
          }
          void handleRequestRoute(dest, activeRoute.mode);
        }

        const { stepIndex, metersToNextTurn } = estimateCurrentStep(
          metrics.alongKm,
          activeRoute
        );
        const step = activeRoute.steps?.[stepIndex];
        const nextAfter = activeRoute.steps?.[stepIndex + 1];
        if (step) {
          const displayInst =
            stepIndex === 0 && nextAfter
              ? `${step.instruction} Sau đó: ${nextAfter.instruction}`
              : step.instruction;
          const remKm = Math.max(0, Math.round((metrics.totalKm - metrics.alongKm) * 10) / 10);
          setNavHud({
            instruction: displayInst,
            metersToTurn: metersToNextTurn,
            remainingKm: remKm,
            offRoute: isOffRoute,
          });
          if (stepIndex > 0 && stepIndex !== lastSpokenStepRef.current && metersToNextTurn <= 150) {
            lastSpokenStepRef.current = stepIndex;
            if (!voiceMuted) {
              speakVietnamese(
                metersToNextTurn > 20
                  ? `Còn ${metersToNextTurn} mét, ${step.instruction}`
                  : step.instruction
              );
            }
          }
        }
      },
      () => {
        showNotice("Không lấy được tín hiệu GPS liên tục.");
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );

    return () => {
      clearTimeout(initTimer);
      navigator.geolocation.clearWatch(watchId);
    };
  }, [navigating, activeRoute, selected, routeTarget, voiceMuted, handleRequestRoute, showNotice]);

  const closeTripPlanner = useCallback(() => {
    corridorActiveRef.current = false;
    setShowTripPlanner(false);
    setActiveRoute(null);
    setNavigating(false);
    setNavHud(null);
    void fetchStations();
  }, [fetchStations]);

  const handleReportStatus = (status: CrowdStatus) => {
    if (!selected) return;
    const targetStationId = selected.id;
    requireAuth(async () => {
      try {
        await api.submitReport(targetStationId, {
          status,
          note: reportNote.trim() || undefined,
        });
        setReportNote("");
        showNotice("Đã cập nhật trạng thái trạm cho cộng đồng");
        await fetchStations();
        const refreshed = await api.getStation(targetStationId);
        setSelected(refreshed);
        const r = await api.getReports(refreshed.id);
        setReports(r);
      } catch (err) {
        showNotice(err instanceof Error ? err.message : "Gửi báo cáo thất bại");
      }
    });
  };

  const mapCenter = useMemo(() => {
    if (searchFly) return searchFly.center;
    if (userLocation) return [userLocation.lat, userLocation.lng] as [number, number];
    return CITY_CENTERS[city] || CITY_CENTERS.Hanoi;
  }, [searchFly, userLocation, city]);

  const mapZoom = searchFly
    ? searchFly.zoom
    : userLocation
      ? radiusKm <= 1
        ? 15
        : radiusKm <= 3
          ? 14
          : radiusKm <= 5
            ? 13
            : 12
      : city === "ALL"
        ? 6
        : 12;

  return (
    <main className="relative flex h-[calc(100vh-4rem)] flex-col overflow-hidden pb-12 md:pb-0 lg:flex-row">
      {toast && (
        <div
          role="status"
          className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg md:bottom-5"
        >
          {toast}
        </div>
      )}

      {/* Mobile Map/List Toggle Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 lg:hidden">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          {displayedStations.length} điểm {userLocation ? `trong ${radiusKm} km` : "trong vùng xem"}
        </span>
        <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMobileTab("map")}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 ${
              mobileTab === "map"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>Bản đồ</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("list")}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 ${
              mobileTab === "list"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Danh sách</span>
          </button>
        </div>
      </div>

      {/* Left Sidebar: Compact Filters + Station Cards */}
      <section
        className={`order-2 flex w-full flex-col overflow-hidden border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 lg:order-1 lg:w-[440px] lg:min-w-[440px] lg:max-w-[440px] lg:shrink-0 lg:h-full ${
          mobileTab === "list" ? "flex-1" : "hidden lg:flex"
        }`}
      >
        <div className="border-b border-slate-200 dark:border-slate-800 p-3 space-y-2">
          {/* Row 1: Spacious Search Input + Voice Controls */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="station-search"
                name="stationSearch"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (corridorActiveRef.current) {
                    corridorActiveRef.current = false;
                    setShowTripPlanner(false);
                    setActiveRoute(null);
                  }
                }}
                placeholder="Tìm tên đường, quận, hãng sạc..."
                aria-label="Tìm trạm sạc"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 pl-9 pr-8 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600 focus:bg-white dark:focus:bg-slate-950"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Xóa từ khóa"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <VoiceSearchButton
              onCommand={handleVoiceCommand}
              voiceMuted={voiceMuted}
              onToggleMute={() => setVoiceMuted((v) => !v)}
            />
          </div>

          {/* Row 2: City + Service Type (+ Scooter Source) */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <div className="relative flex items-center w-[112px] shrink-0">
              <MapPin className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <select
                value={city}
                aria-label="Chọn tỉnh thành"
                onChange={(e) => {
                  setCity(e.target.value);
                  setUserLocation(null);
                  setNearbyError(null);
                  setQuery("");
                  setDebouncedQuery("");
                  setViewportBounds(null);
                  if (corridorActiveRef.current) {
                    corridorActiveRef.current = false;
                    setShowTripPlanner(false);
                    setActiveRoute(null);
                  }
                }}
                className="h-8 w-full appearance-none truncate rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-6 pr-5 font-semibold text-slate-800 dark:text-slate-100 outline-none transition-colors hover:border-emerald-500/60 focus:border-emerald-600 cursor-pointer"
              >
                {CITY_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-slate-400" />
            </div>

            <div className="relative flex flex-1 min-w-[140px] items-center">
              <BatteryCharging className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <select
                value={serviceFilter}
                aria-label="Chọn loại trạm sạc hoặc tủ đổi pin"
                onChange={(e) => {
                  setServiceFilter(e.target.value);
                  if (e.target.value !== "CHARGING_SCOOTER") {
                    setScooterSourceFilter("PRIVATE");
                  }
                }}
                className="h-8 w-full appearance-none truncate rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-6 pr-5 font-semibold text-slate-800 dark:text-slate-100 outline-none transition-colors hover:border-emerald-500/60 focus:border-emerald-600 cursor-pointer"
              >
                <option value="CHARGING_CAR">Trạm sạc ô tô</option>
                <option value="CHARGING_SCOOTER">Trạm sạc xe máy điện</option>
                <option value="BATTERY_SWAP">Tủ đổi pin</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-slate-400" />
            </div>

            {serviceFilter === "CHARGING_SCOOTER" && (
              <div className="relative flex items-center w-[116px] shrink-0">
                <select
                  value={scooterSourceFilter}
                  aria-label="Lọc nguồn trạm sạc xe máy điện"
                  onChange={(e) => setScooterSourceFilter(e.target.value)}
                  className="h-8 w-full appearance-none truncate rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-2.5 pr-5 font-semibold text-slate-800 dark:text-slate-100 outline-none transition-colors hover:border-emerald-500/60 focus:border-emerald-600 cursor-pointer"
                >
                  <option value="PRIVATE">Trạm tư nhân</option>
                  <option value="VINFAST">Trạm VinFast</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-slate-400" />
              </div>
            )}
          </div>

          {/* Row 3: Quick Action Pills (wrap cleanly, never clip) */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => {
                if (corridorActiveRef.current) {
                  corridorActiveRef.current = false;
                  setShowTripPlanner(false);
                  setActiveRoute(null);
                }
                requestNearbyLocation();
              }}
              disabled={locating}
              className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 font-semibold shrink-0 transition-colors ${
                userLocation
                  ? "bg-emerald-600 text-white"
                  : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
              }`}
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>{locating ? "Đang tìm..." : "Gần tôi"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (showTripPlanner) {
                  closeTripPlanner();
                } else {
                  setShowTripPlanner(true);
                }
              }}
              title="Tìm trạm sạc dọc hành trình A → B"
              className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border px-2.5 font-semibold transition-colors ${
                showTripPlanner
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-emerald-400"
              }`}
            >
              <RouteIcon className="h-3.5 w-3.5" />
              <span>Hành trình A→B</span>
            </button>

            {user && (
              <button
                type="button"
                onClick={() => setOnlyFavorites((v) => !v)}
                aria-label="Đã lưu"
                title="Trạm đã lưu"
                className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border px-2.5 font-semibold transition-colors ${
                  effectiveFavorites
                    ? "border-rose-600 bg-rose-600 text-white shadow-xs"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-rose-400"
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${effectiveFavorites ? "fill-current" : ""}`} />
                <span>Đã lưu</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => requireAuth(() => setShowAddModal(true))}
              className="ml-auto inline-flex h-8 items-center gap-1 rounded-xl bg-slate-900 dark:bg-slate-800 px-2.5 font-semibold text-white hover:bg-slate-800 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Báo trạm</span>
            </button>
          </div>

          {/* Nearby Radius Controls */}
          {userLocation && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                  Bán kính:
                </span>
                {RADIUS_OPTIONS.map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setRadiusKm(km)}
                    className={`px-2 py-0.5 rounded-md font-bold ${
                      radiusKm === km
                        ? "bg-emerald-600 text-white"
                        : "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300"
                    }`}
                  >
                    {km} km
                  </button>
                ))}
                <span className="text-emerald-800 dark:text-emerald-300 font-semibold ml-1 tabular-nums">
                  ({displayedStations.length} trạm)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUserLocation(null);
                  setSearchFly(null);
                }}
                className="text-emerald-700 dark:text-emerald-300 font-semibold hover:underline shrink-0"
              >
                Thoát
              </button>
            </div>
          )}

          {/* Friendly Geolocation Error */}
          {nearbyError && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span className="flex-1">{nearbyError}</span>
              <button
                type="button"
                onClick={() => setNearbyError(null)}
                aria-label="Đóng thông báo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Optional EV Trip Planner A -> B */}
        {showTripPlanner && (
          <TripPlannerPanel
            userLocation={userLocation}
            onClose={closeTripPlanner}
            onTripPlanned={(res) => {
              corridorActiveRef.current = true;
              setActiveRoute(res.route);
              const stopStations = res.stops.map((s) => s.station);
              if (stopStations.length > 0) {
                setStations(stopStations);
                setSelected(null);
              }
              setSearchFly({
                center: [
                  (res.fromLat + res.toLat) / 2,
                  (res.fromLng + res.toLng) / 2,
                ],
                zoom: res.route.distanceKm > 250 ? 7 : 9,
              });
            }}
            onSelectStop={(stationId) => {
              const found = stations.find((s) => s.id === stationId);
              if (found) handleMarkerSelect(found);
            }}
          />
        )}

        {/* Station List or Selected Detail */}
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
              onShare={handleShareStation}
              onClose={() => {
                setSelected(null);
                setActiveRoute(null);
                setNavigating(false);
                setNavHud(null);
              }}
              route={activeRoute}
              routeMode={serviceFilter === "CHARGING_CAR" ? "CAR" : "SCOOTER"}
              routeLoading={routeLoading}
              navigating={navigating}
              onToggleNavigation={() => {
                setNavigating((v) => {
                  if (v) {
                    setNavHud(null);
                  } else {
                    setMobileTab("map");
                  }
                  return !v;
                });
              }}
              onRequestRoute={(mode) => {
                void handleRequestRoute(selected, mode);
              }}
              onClearRoute={() => {
                setActiveRoute(null);
                setNavigating(false);
                setNavHud(null);
              }}
              reviews={reviews}
              onSubmitReview={(rating, comment) => {
                const targetId = selected.id;
                requireAuth(async () => {
                  try {
                    const created = await api.submitReview(targetId, {
                      rating,
                      comment,
                    });
                    setReviews((prev) => [created, ...prev]);
                    showNotice("Đã gửi đánh giá trạm sạc");
                  } catch (err) {
                    showNotice(
                      err instanceof Error ? err.message : "Gửi đánh giá thất bại"
                    );
                  }
                });
              }}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Đang tải dữ liệu trạm sạc...
                </div>
              ) : displayedStations.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Không có trạm sạc phù hợp bộ lọc {userLocation ? `trong bán kính ${radiusKm} km` : "trong vùng xem này"}.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setServiceFilter("CHARGING_CAR");
                      setScooterSourceFilter("PRIVATE");
                      setOnlyFavorites(false);
                      setQuery("");
                    }}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              ) : (
                <>
                  {visibleStations.map((st) => {
                    const op = operatorBadge(st);
                    const fac = facilityBadge(st);
                    const badge = statusBadge(st.crowdStatus);
                    const qr = hasQrPayment(st);
                    const isFav = favoriteIds.includes(st.id);

                    return (
                      <div
                        key={st.id}
                        ref={(el) => {
                          cardRefs.current[st.id] = el;
                        }}
                        onClick={() => {
                          setSelected(st);
                          setActiveRoute(null);
                        }}
                        className="cursor-pointer p-3.5 hover:bg-slate-50 dark:hover:bg-slate-900/70 transition-colors space-y-1.5"
                      >
                        {/* Line 1: Meaningful Title + Operator Badge + Facility Badge + QR Badge */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                              {formatStationTitle(st)}
                            </span>
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${op.cls}`}>
                              {op.text}
                            </span>
                            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold shrink-0 ${fac.cls}`}>
                              {fac.label}
                            </span>
                            {qr && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                                <QrCode className="h-2.5 w-2.5" />
                                Thanh toán QR
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Line 2: Full Address (max 2 lines) */}
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-snug">
                          {formatStationAddress(st)}
                        </p>

                        {/* Line 3: Distance, Connectors/Power, Status, Price & Quick Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
                          <div className="flex flex-wrap items-center gap-1.5 text-slate-600 dark:text-slate-300">
                            {typeof st.distanceKm === "number" && (
                              <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                Cách {st.distanceKm.toFixed(1)} km
                              </span>
                            )}
                            <span>
                              {st.connectorTypes || (st.vehicleSupport === "SCOOTER" ? "220V" : "CCS2")}
                              {st.maxPowerKw ? ` · ${st.maxPowerKw}kW` : ""}
                            </span>
                            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${badge.cls}`}>
                              {badge.label}
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                              {formatVnd(st.pricePerKwhVnd)}/kWh
                              {st.priceEstimated !== false ? " (Ước tính)" : ""}
                            </span>
                          </div>

                          <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelected(st);
                                void handleRequestRoute(
                                  st,
                                  serviceFilter === "CHARGING_CAR" ? "CAR" : "SCOOTER"
                                );
                              }}
                              aria-label="Chỉ đường trên bản đồ"
                              className="inline-flex items-center gap-0.5 rounded px-1.5 py-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800"
                            >
                              <Navigation className="h-3 w-3" />
                              <span>Đi</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFavorite(st.id)}
                              aria-label="Lưu trạm"
                              className={`rounded p-1 ${
                                isFav ? "text-rose-600" : "text-slate-400 hover:text-slate-700"
                              }`}
                            >
                              <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-current" : ""}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleShareStation(st)}
                              aria-label="Chia sẻ"
                              className="rounded p-1 text-slate-400 hover:text-slate-700"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {displayedStations.length > visibleLimit && (
                    <div className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleLimit((n) => n + 40)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                      >
                        Xem thêm ({displayedStations.length - visibleLimit} điểm còn lại)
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
        className={`relative order-1 min-w-0 flex-1 lg:order-2 lg:block lg:h-full ${
          mobileTab === "map" ? "block h-full" : "hidden"
        }`}
      >
        {!navigating && !activeRoute && (
          <div className="pointer-events-auto absolute top-3 left-3 right-3 z-[950] flex items-center gap-2 lg:hidden">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên đường, quận, hãng sạc..."
                aria-label="Tìm trạm sạc trên bản đồ"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-950/95 backdrop-blur py-2.5 pl-9 pr-8 text-sm text-slate-900 dark:text-slate-100 shadow-lg outline-none focus:border-emerald-600"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => requestNearbyLocation()}
              disabled={locating}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold shadow-lg backdrop-blur border ${
                userLocation
                  ? "bg-emerald-600 text-white border-emerald-500"
                  : "bg-white/95 dark:bg-slate-950/95 text-emerald-700 dark:text-emerald-400 border-slate-200 dark:border-slate-700"
              }`}
            >
              <LocateFixed className="h-4 w-4" />
              <span>Gần tôi</span>
            </button>
          </div>
        )}
        {navigating && navHud ? (
          <div className="pointer-events-auto absolute top-3 left-1/2 z-[1000] -translate-x-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-emerald-400/50 bg-slate-950/90 backdrop-blur px-4 py-3 text-white shadow-2xl flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                {navHud.offRoute
                  ? "Đang tính lại tuyến..."
                  : `Rẽ sau ~${navHud.metersToTurn}m · Còn ${navHud.remainingKm.toFixed(1)} km tới đích`}
              </div>
              <div className="text-sm font-bold leading-snug line-clamp-2 mt-0.5">
                {navHud.instruction}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setNavigating(false);
                setNavHud(null);
              }}
              className="rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shrink-0"
            >
              Dừng
            </button>
          </div>
        ) : activeRoute ? (
          <div className="pointer-events-auto absolute top-3 left-1/2 z-[1000] -translate-x-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-950/95 backdrop-blur px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-2.5">
            <div className="min-w-0 text-xs">
              <div className="font-extrabold text-slate-900 dark:text-slate-50 tabular-nums truncate">
                {activeRoute.distanceKm} km · ~{activeRoute.durationMinutes} phút
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {activeRoute.mode === "SCOOTER" ? "Xe máy (tránh cao tốc)" : "Ô tô điện"}
                {(selected || routeTarget) ? ` → ${formatStationTitle((selected || routeTarget)!)}` : ""}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setNavigating(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-bold text-white transition-colors"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Bắt đầu</span>
              </button>
              <button
                type="button"
                aria-label="Đóng tuyến đường"
                onClick={() => {
                  setActiveRoute(null);
                  setNavigating(false);
                  setNavHud(null);
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : null}

        {selected && !navigating && !activeRoute && (
          <div className="pointer-events-auto absolute bottom-3 left-3 right-16 z-[1000] lg:hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-950/95 backdrop-blur p-3 shadow-2xl space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                  {formatStationTitle(selected)}
                </div>
                {selected.address && (
                  <div className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {selected.address}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {new Intl.NumberFormat("vi-VN").format(selected.pricePerKwhVnd || 3858)}đ/kWh
                {selected.distanceKm != null ? ` · ${selected.distanceKm.toFixed(1)} km` : ""}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMobileTab("list")}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Chi tiết
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleRequestRoute(
                      selected,
                      serviceFilter === "CHARGING_CAR" ? "CAR" : "SCOOTER"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  <span>Chỉ đường</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {(activeRoute || navigating) && (selected || routeTarget) && (navigating || !selected) && (
          <div className="pointer-events-auto absolute bottom-3 left-3 right-16 z-[1000] lg:left-1/2 lg:right-auto lg:-translate-x-1/2 lg:w-[calc(100%-2rem)] lg:max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-950/95 backdrop-blur px-3.5 py-2 shadow-xl flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <span>Điểm đến</span>
                {activeRoute && (
                  <span className="text-slate-400 dark:text-slate-500 normal-case font-semibold tabular-nums">
                    · {activeRoute.distanceKm} km (~{activeRoute.durationMinutes} phút)
                  </span>
                )}
              </div>
              <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-50">
                {formatStationTitle((selected || routeTarget)!)}
              </div>
              {(selected || routeTarget)!.address && (
                <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {(selected || routeTarget)!.address}
                </div>
              )}
            </div>
            {!selected && routeTarget && !navigating && (
              <button
                type="button"
                onClick={() => setSelected(routeTarget)}
                className="shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Chi tiết
              </button>
            )}
          </div>
        )}

        <StationMap
          stations={displayedStations}
          selectedStation={selected}
          cityCenter={mapCenter}
          cityZoom={mapZoom}
          userLocation={navGpsLocation || userLocation}
          radiusKm={radiusKm}
          routeCoordinates={activeRoute?.coordinates ?? null}
          onSelect={handleMarkerSelect}
          onBoundsChange={(b) => {
            if (
              debouncedQueryRef.current ||
              userLocationRef.current ||
              corridorActiveRef.current ||
              navigating
            )
              return;
            setViewportBounds(b);
          }}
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
