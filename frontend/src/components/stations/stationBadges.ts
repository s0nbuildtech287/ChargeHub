import { CrowdStatus, SourceType, VehicleSupport } from "@/lib/api";

export function statusBadge(status: CrowdStatus) {
  switch (status) {
    case "AVAILABLE":
      return {
        label: "Đang trống",
        cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    case "BUSY":
      return {
        label: "Đang đông",
        cls: "bg-amber-50 text-amber-700 border-amber-200",
      };
    case "BROKEN":
      return {
        label: "Có trụ lỗi",
        cls: "bg-red-50 text-red-700 border-red-200",
      };
    default:
      return {
        label: "Chưa có báo cáo",
        cls: "bg-slate-100 text-slate-600 border-slate-200",
      };
  }
}

export function sourceLabel(src: SourceType) {
  if (src === "CHARGEHUB")
    return { text: "ChargeHub QR", cls: "bg-emerald-600 text-white" };
  if (src === "VGREEN")
    return { text: "V-Green", cls: "bg-sky-600 text-white" };
  if (src === "COMMUNITY")
    return { text: "Cộng đồng", cls: "bg-indigo-600 text-white" };
  return { text: "Trạm công cộng", cls: "bg-slate-700 text-white" };
}

export function vehicleLabel(v: VehicleSupport) {
  if (v === "SCOOTER") return "Xe máy điện";
  if (v === "CAR") return "Ô tô điện";
  return "Xe máy & Ô tô điện";
}
