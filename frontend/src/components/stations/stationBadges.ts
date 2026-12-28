import { CrowdStatus, Station, VehicleSupport } from "@/lib/api";

export function statusBadge(status: CrowdStatus) {
  switch (status) {
    case "AVAILABLE":
      return {
        label: "Đang trống",
        cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
      };
    case "BUSY":
      return {
        label: "Đang đông",
        cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
      };
    case "BROKEN":
      return {
        label: "Có trụ lỗi",
        cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
      };
    default:
      return {
        label: "Chưa rõ tình trạng",
        cls: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      };
  }
}

export function operatorBadge(station: Station) {
  const op = (station.operatorName || "").trim();
  if (station.sourceType === "VGREEN" || op.toLowerCase().includes("v-green")) {
    return {
      text: "VinFast · V-Green",
      cls: "bg-sky-600 text-white",
    };
  }
  if (op && op !== "Chưa xác định hãng" && op !== "Đối tác ChargeHub") {
    return {
      text: op,
      cls: "bg-slate-800 text-white dark:bg-slate-700",
    };
  }
  if (station.sourceType === "CHARGEHUB") {
    return {
      text: "Đối tác ChargeHub",
      cls: "bg-emerald-700 text-white",
    };
  }
  return {
    text: "Chưa rõ hãng",
    cls: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };
}

export function hasQrPayment(station: Station): boolean {
  return (
    station.sourceType === "CHARGEHUB" ||
    (Array.isArray(station.ports) && station.ports.length > 0)
  );
}

export function formatStationTitle(station: Station): string {
  const raw = (station.name || "").trim();
  if (!raw || raw.toLowerCase().startsWith("trạm sạc công cộng")) {
    const op = operatorBadge(station).text;
    const prefix =
      op === "Chưa rõ hãng"
        ? isBatterySwapStation(station)
          ? "Tủ đổi pin"
          : "Trạm sạc"
        : op;
    const place =
      station.address &&
      !station.address.includes("(OpenStreetMap)") &&
      station.address !== "Toàn quốc"
        ? station.address.split(",")[0].trim()
        : station.city || "Việt Nam";
    return `${prefix} – ${place}`;
  }
  return raw;
}

export function formatStationAddress(station: Station): string {
  const addr = (station.address || "").trim();
  const missing =
    station.addressResolved === false ||
    !addr ||
    addr.includes("(OpenStreetMap)") ||
    addr === "Toàn quốc" ||
    addr === "Việt Nam";
  if (missing) {
    return `Đang cập nhật địa chỉ · ${station.lat.toFixed(4)}, ${station.lng.toFixed(4)}`;
  }
  return addr;
}

export function formatDataSource(source?: string): string {
  switch (source) {
    case "OSM":
      return "OpenStreetMap";
    case "GOOGLE_MAPS":
      return "Google Maps";
    case "DILAB":
      return "Dilab Open API";
    case "CHARGEHUB":
      return "Đối tác ChargeHub";
    case "COMMUNITY":
      return "Cộng đồng đóng góp";
    default:
      return "Tổng hợp công khai";
  }
}

export function vehicleLabel(v: VehicleSupport) {
  if (v === "SCOOTER") return "Xe máy điện";
  if (v === "CAR") return "Ô tô điện";
  return "Xe máy & Ô tô điện";
}

export function isBatterySwapStation(station: Station): boolean {
  if (station.facilityType === "BATTERY_SWAP") return true;
  const hay = [
    station.name,
    station.amenities,
    station.connectorTypes,
    station.operatorName,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return (
    hay.includes("đổi pin") ||
    hay.includes("tủ pin") ||
    hay.includes("battery_swap") ||
    hay.includes("battery swap") ||
    hay.includes("swap") ||
    hay.includes("selex")
  );
}

export function facilityBadge(station: Station) {
  if (isBatterySwapStation(station)) {
    return {
      isSwap: true,
      label: "Tủ đổi pin",
      cls: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
    };
  }
  return {
    isSwap: false,
    label: "Trạm sạc",
    cls: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800",
  };
}
