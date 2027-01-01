"use client";

import { useCallback, useEffect, useRef } from "react";
import L from "leaflet";
import { Station } from "@/lib/api";

interface StationMapProps {
  stations: Station[];
  selectedStation: Station | null;
  cityCenter: [number, number];
  cityZoom?: number;
  userLocation?: { lat: number; lng: number } | null;
  radiusKm?: number;
  routeCoordinates?: [number, number][] | null;
  onSelect: (station: Station) => void;
  onBoundsChange?: (bounds: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  }) => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getMarkerColors(station: Station) {
  const fill =
    station.sourceType === "CHARGEHUB"
      ? "#059669"
      : station.sourceType === "VGREEN"
        ? "#0284C7"
        : "#475569";

  const ring =
    station.crowdStatus === "AVAILABLE"
      ? "#10B981"
      : station.crowdStatus === "BUSY"
        ? "#F59E0B"
        : station.crowdStatus === "BROKEN"
          ? "#EF4444"
          : "#FFFFFF";

  return { fill, ring };
}

function statusText(status: Station["crowdStatus"]): string {
  switch (status) {
    case "AVAILABLE":
      return "Còn trống";
    case "BUSY":
      return "Đang đông";
    case "BROKEN":
      return "Đang hỏng";
    default:
      return "Chưa rõ tình trạng";
  }
}

function isSwapStation(st: Station): boolean {
  if (st.facilityType === "BATTERY_SWAP") return true;
  const hay = [st.name, st.amenities, st.connectorTypes, st.operatorName]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return (
    hay.includes("đổi pin") ||
    hay.includes("tủ pin") ||
    hay.includes("battery_swap") ||
    hay.includes("swap") ||
    hay.includes("selex")
  );
}

function buildPopupHtml(st: Station): string {
  const { fill } = getMarkerColors(st);
  const isSwap = isSwapStation(st);
  const typeBadge = isSwap
    ? `<span style="display:inline-block;background:#ede9fe;color:#6d28d9;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;margin-bottom:4px;">Tủ đổi pin</span>`
    : `<span style="display:inline-block;background:#ccfbf1;color:#0f766e;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;margin-bottom:4px;">Trạm sạc</span>`;
  return `<div style="width:100%;max-width:225px;white-space:normal;word-break:break-word;overflow-wrap:anywhere;font-family:inherit;">
    ${typeBadge}
    <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:2px;line-height:1.3;">${escapeHtml(st.name)}</div>
    <div style="font-size:11px;color:#475569;margin-bottom:4px;line-height:1.35;">${escapeHtml(st.address)}</div>
    <div style="font-size:11px;font-weight:600;color:${fill};">${statusText(st.crowdStatus)} • ${new Intl.NumberFormat("vi-VN").format(st.pricePerKwhVnd)}đ/kWh</div>
  </div>`;
}

export default function StationMap({
  stations,
  selectedStation,
  cityCenter,
  cityZoom = 6,
  userLocation = null,
  radiusKm = 5,
  routeCoordinates = null,
  onSelect,
  onBoundsChange,
}: StationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const popupRef = useRef<L.Popup | null>(null);
  const stationsRef = useRef<Station[]>(stations);
  const selectedIdRef = useRef<number | null>(selectedStation?.id ?? null);
  const onSelectRef = useRef(onSelect);
  const onBoundsChangeRef = useRef(onBoundsChange);
  const initialCenterRef = useRef<[number, number]>(cityCenter);
  const initialZoomRef = useRef<number>(cityZoom);

  useEffect(() => {
    stationsRef.current = stations;
    selectedIdRef.current = selectedStation?.id ?? null;
    onSelectRef.current = onSelect;
    onBoundsChangeRef.current = onBoundsChange;
  });

  const addSingleMarker = useCallback((
    st: Station,
    layer: L.LayerGroup,
    offsetLat: number,
    offsetLng: number
  ) => {
    const { fill, ring } = getMarkerColors(st);
    const isSelected = st.id === selectedIdRef.current;
    const visualSize = isSelected ? 34 : 28;
    const hitSize = 40; // Accessible touch target >= 40px
    const badge = isSwapStation(st)
      ? "🔋"
      : st.sourceType === "CHARGEHUB"
        ? "⚡"
        : st.sourceType === "VGREEN"
          ? "V"
          : "P";

    const icon = L.divIcon({
      className: "chargehub-pin",
      html: `<div style="
        width:${hitSize}px;
        height:${hitSize}px;
        display:flex;
        align-items:center;
        justify-content:center;
        cursor:pointer;
      "><div style="
        width:${visualSize}px;
        height:${visualSize}px;
        border-radius:9999px;
        background:${fill};
        border:2.5px solid ${isSelected ? "#0F172A" : ring};
        color:#fff;
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight:700;
        font-size:${isSelected ? 14 : 12}px;
        box-shadow:0 3px 8px rgba(15,23,42,0.28);
      ">${badge}</div></div>`,
      iconSize: [hitSize, hitSize],
      iconAnchor: [hitSize / 2, hitSize / 2],
    });

    const marker = L.marker([st.lat + offsetLat, st.lng + offsetLng], { icon });
    marker.on("click", () => {
      onSelectRef.current(st);
    });

    marker.addTo(layer);
  }, []);

  const renderViewport = useCallback(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const zoom = map.getZoom();
    const bounds = map.getBounds().pad(0.2);
    const visible = stationsRef.current.filter((st) =>
      bounds.contains([st.lat, st.lng])
    );

    if (zoom < 13) {
      const cellSize = 52;
      const grid = new Map<string, Station[]>();

      visible.forEach((st) => {
        const pt = map.latLngToContainerPoint([st.lat, st.lng]);
        const gx = Math.floor(pt.x / cellSize);
        const gy = Math.floor(pt.y / cellSize);
        const key = `${gx}:${gy}`;
        const bucket = grid.get(key);
        if (bucket) {
          bucket.push(st);
        } else {
          grid.set(key, [st]);
        }
      });

      grid.forEach((group) => {
        if (group.length === 1) {
          addSingleMarker(group[0], layer, 0, 0);
          return;
        }
        const avgLat =
          group.reduce((sum, s) => sum + s.lat, 0) / group.length;
        const avgLng =
          group.reduce((sum, s) => sum + s.lng, 0) / group.length;
        const hasChargeHub = group.some((s) => s.sourceType === "CHARGEHUB");
        const count = group.length;
        const size = count >= 100 ? 44 : count >= 10 ? 38 : 34;
        const bg = hasChargeHub ? "#059669" : "#0F172A";

        const clusterIcon = L.divIcon({
          className: "",
          html: `<div class="chargehub-cluster" style="width:${size}px;height:${size}px;background:${bg};cursor:pointer;">${count}</div>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });

        const clusterMarker = L.marker([avgLat, avgLng], {
          icon: clusterIcon,
        });
        clusterMarker.on("click", () => {
          map.setView([avgLat, avgLng], Math.min(15, zoom + 3), {
            animate: true,
          });
        });
        clusterMarker.addTo(layer);
      });
      return;
    }

    // Zoom >= 13: spread overlapping pins slightly so touch targets don't collide
    const coordCounts = new Map<string, number>();
    visible.forEach((st) => {
      const key = `${st.lat.toFixed(4)}:${st.lng.toFixed(4)}`;
      const idx = coordCounts.get(key) ?? 0;
      coordCounts.set(key, idx + 1);
      const angle = idx * 2.1;
      const offsetLat = idx === 0 ? 0 : Math.sin(angle) * 0.00018 * Math.min(idx, 4);
      const offsetLng = idx === 0 ? 0 : Math.cos(angle) * 0.00018 * Math.min(idx, 4);
      addSingleMarker(st, layer, offsetLat, offsetLng);
    });
  }, [addSingleMarker]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: initialCenterRef.current,
      zoom: initialZoomRef.current,
      zoomControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    const userLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);
    layerRef.current = layer;
    userLayerRef.current = userLayer;
    routeLayerRef.current = routeLayer;
    mapRef.current = map;

    const emitBounds = () => {
      if (!onBoundsChangeRef.current) return;
      const b = map.getBounds().pad(0.15);
      onBoundsChangeRef.current({
        minLat: b.getSouth(),
        maxLat: b.getNorth(),
        minLng: b.getWest(),
        maxLng: b.getEast(),
      });
    };

    map.on("zoomend moveend", () => {
      renderViewport();
      emitBounds();
    });

    renderViewport();
    emitBounds();

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      routeLayerRef.current = null;
      popupRef.current = null;
    };
  }, [renderViewport]);

  useEffect(() => {
    const userLayer = userLayerRef.current;
    if (!userLayer) return;
    userLayer.clearLayers();
    if (!userLocation) return;

    L.circle([userLocation.lat, userLocation.lng], {
      radius: radiusKm * 1000,
      color: "#059669",
      fillColor: "#10B981",
      fillOpacity: 0.08,
      weight: 1.5,
      dashArray: "6 4",
    }).addTo(userLayer);

    L.circleMarker([userLocation.lat, userLocation.lng], {
      radius: 8,
      color: "#FFFFFF",
      weight: 3,
      fillColor: "#2563EB",
      fillOpacity: 1,
    })
      .bindTooltip("Vị trí của bạn", { direction: "top" })
      .addTo(userLayer);
  }, [userLocation, radiusKm]);

  useEffect(() => {
    const routeLayer = routeLayerRef.current;
    const map = mapRef.current;
    if (!routeLayer || !map) return;
    routeLayer.clearLayers();
    if (!routeCoordinates || routeCoordinates.length < 2) return;

    // High-contrast Google-Maps-style casing + vivid blue core + directional dashes
    L.polyline(routeCoordinates, {
      color: "#ffffff",
      weight: 10,
      opacity: 0.92,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    const routeLine = L.polyline(routeCoordinates, {
      color: "#0284c7",
      weight: 6,
      opacity: 1,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    L.polyline(routeCoordinates, {
      color: "#7dd3fc",
      weight: 2.5,
      opacity: 0.9,
      dashArray: "8 12",
      lineCap: "round",
    }).addTo(routeLayer);

    const start = routeCoordinates[0];
    const end = routeCoordinates[routeCoordinates.length - 1];

    L.circleMarker(start, {
      radius: 8,
      color: "#ffffff",
      weight: 3,
      fillColor: "#2563eb",
      fillOpacity: 1,
    })
      .bindTooltip("Điểm xuất phát", { direction: "top" })
      .addTo(routeLayer);

    L.circleMarker(end, {
      radius: 8,
      color: "#ffffff",
      weight: 3,
      fillColor: "#10b981",
      fillOpacity: 1,
    })
      .bindTooltip("Điểm đến", { direction: "top" })
      .addTo(routeLayer);

    map.fitBounds(routeLine.getBounds(), { padding: [55, 55], maxZoom: 16 });
  }, [routeCoordinates]);

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.flyTo(cityCenter, cityZoom, { duration: 0.5 });
    }
  }, [cityCenter, cityZoom]);

  // Re-render pins when stations change & close stale popup if selected station is filtered out
  useEffect(() => {
    renderViewport();
    const map = mapRef.current;
    if (map && popupRef.current) {
      const stillVisible =
        selectedIdRef.current !== null &&
        stations.some((s) => s.id === selectedIdRef.current);
      if (!stillVisible) {
        map.closePopup(popupRef.current);
        popupRef.current = null;
      }
    }
  }, [stations, renderViewport]);

  // Open or update standalone popup whenever selectedStation ID, address, or status changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!selectedStation) {
      if (popupRef.current) {
        map.closePopup(popupRef.current);
        popupRef.current = null;
      }
      renderViewport();
      return;
    }

    const nextZoom = Math.max(map.getZoom(), 14);
    const currentCenter = map.getCenter();
    const dist = Math.hypot(
      currentCenter.lat - selectedStation.lat,
      currentCenter.lng - selectedStation.lng
    );
    if (dist > 0.0005 || map.getZoom() < 14) {
      map.setView([selectedStation.lat, selectedStation.lng], nextZoom, {
        animate: false,
      });
    }
    renderViewport();

    if (popupRef.current && popupRef.current.isOpen()) {
      popupRef.current
        .setLatLng([selectedStation.lat, selectedStation.lng])
        .setContent(buildPopupHtml(selectedStation));
    } else {
      popupRef.current = L.popup({ closeButton: true, offset: [0, -12], maxWidth: 250 })
        .setLatLng([selectedStation.lat, selectedStation.lng])
        .setContent(buildPopupHtml(selectedStation))
        .openOn(map);
    }
  }, [selectedStation, renderViewport]);

  return <div ref={containerRef} className="h-full w-full" />;
}
