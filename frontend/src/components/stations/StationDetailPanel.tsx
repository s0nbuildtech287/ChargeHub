"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Navigation,
  QrCode,
  Share2,
  X,
} from "lucide-react";
import { CrowdStatus, formatVnd, RouteResponse, Station, StatusReport } from "@/lib/api";
import {
  facilityBadge,
  formatDataSource,
  formatStationAddress,
  formatStationTitle,
  hasQrPayment,
  operatorBadge,
  statusBadge,
  vehicleLabel,
} from "./stationBadges";

interface StationDetailPanelProps {
  station: Station;
  reports: StatusReport[];
  isFavorite: boolean;
  totalDisplayed: number;
  reportNote: string;
  onReportNoteChange: (val: string) => void;
  onReportStatus: (status: CrowdStatus) => void;
  onToggleFavorite: (id: number) => void;
  onShare: (station: Station) => void;
  onClose: () => void;
  route?: RouteResponse | null;
  routeMode?: "CAR" | "SCOOTER";
  routeLoading?: boolean;
  onRequestRoute?: (mode: "CAR" | "SCOOTER") => void;
  onClearRoute?: () => void;
}

export function StationDetailPanel({
  station,
  reports,
  isFavorite,
  totalDisplayed,
  reportNote,
  onReportNoteChange,
  onReportStatus,
  onToggleFavorite,
  onShare,
  onClose,
  route = null,
  routeMode = "CAR",
  routeLoading = false,
  onRequestRoute,
  onClearRoute,
}: StationDetailPanelProps) {
  const op = operatorBadge(station);
  const fac = facilityBadge(station);
  const qr = hasQrPayment(station);
  const badge = statusBadge(station.crowdStatus);
  const isEstimatedPrice = station.priceEstimated !== false;
  const updatedText = station.lastReportedAt || station.createdAt;

  return (
    <div className="p-4 space-y-4 min-w-0">
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
            <span className={`rounded px-2 py-0.5 text-xs font-semibold ${op.cls}`}>
              {op.text}
            </span>
            <span className={`rounded border px-2 py-0.5 text-xs font-semibold ${fac.cls}`}>
              {fac.label}
            </span>
            {qr && (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">
                <QrCode className="h-3 w-3" />
                Thanh toán QR
              </span>
            )}
            <span className={`rounded border px-2 py-0.5 text-xs font-medium ${badge.cls}`}>
              {badge.label}
            </span>
            <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              {vehicleLabel(station.vehicleSupport)}
            </span>
            {station.verificationStatus === "VERIFIED" || station.verificationStatus === "OPERATIONAL" ? (
              <span className="rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {station.verificationStatus === "OPERATIONAL" ? "Đang hoạt động" : "Đã xác minh"}
              </span>
            ) : (
              <span className="rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                Chưa xác minh thực tế
              </span>
            )}
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            {formatStationTitle(station)}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {formatStationAddress(station)}
          </p>
          {typeof station.distanceKm === "number" && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
              Cách bạn {station.distanceKm.toFixed(1)} km
            </p>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onShare(station)}
            aria-label="Chia sẻ trạm sạc"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(station.id)}
            aria-label="Lưu trạm yêu thích"
            className={`rounded-lg p-1.5 ${
              isFavorite
                ? "text-rose-600 bg-rose-50 dark:bg-rose-950/60"
                : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết trạm"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Price & Directions */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-xs">
        <div>
          <span className="text-slate-500 dark:text-slate-400">Giá sạc: </span>
          <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatVnd(station.pricePerKwhVnd)}/kWh
          </span>
          {isEstimatedPrice && (
            <span className="ml-1.5 rounded bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
              Ước tính
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <a
            href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${station.lat},${station.lng}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300 hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            <span>Street View</span>
          </a>
          {onRequestRoute ? (
            <button
              type="button"
              disabled={routeLoading}
              onClick={() => onRequestRoute(routeMode)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>{routeLoading ? "Đang tìm đường..." : "Chỉ đường trên map"}</span>
            </button>
          ) : (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 font-semibold text-sky-700 dark:text-sky-400 hover:underline"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>Chỉ đường</span>
            </a>
          )}
        </div>
      </div>

      {/* In-app Route & Turn-by-Turn Steps */}
      {route && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35 p-3 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-emerald-900 dark:text-emerald-200 tabular-nums">
                {route.distanceKm} km · khoảng {route.durationMinutes} phút
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                {route.mode === "SCOOTER"
                  ? "Chế độ Xe máy điện · Tự động tránh cao tốc"
                  : "Chế độ Ô tô điện"}
                {" · "}Nguồn {route.provider}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {onRequestRoute && (
                <div className="inline-flex rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => onRequestRoute("SCOOTER")}
                    className={`rounded-md px-2 py-0.5 ${
                      route.mode === "SCOOTER"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Xe máy
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestRoute("CAR")}
                    className={`rounded-md px-2 py-0.5 ${
                      route.mode === "CAR"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Ô tô
                  </button>
                </div>
              )}
              {onClearRoute && (
                <button
                  type="button"
                  onClick={onClearRoute}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  Đóng
                </button>
              )}
            </div>
          </div>

          {route.mode === "SCOOTER" && (
            <p className="rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-300">
              Lộ trình tham khảo cho xe máy (tránh cao tốc) — luôn quan sát biển báo cấm xe máy tại cầu vượt/hầm chui.
            </p>
          )}

          {route.steps.length > 0 && (
            <ol className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {route.steps.map((st, idx) => (
                <li
                  key={idx}
                  className="flex items-start justify-between gap-2 rounded-lg bg-white/80 dark:bg-slate-900/80 px-2.5 py-1.5"
                >
                  <span className="text-slate-800 dark:text-slate-200">
                    {idx + 1}. {st.instruction}
                  </span>
                  {st.distanceKm > 0 && (
                    <span className="shrink-0 font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {st.distanceKm < 1
                        ? `${Math.round(st.distanceKm * 1000)}m`
                        : `${st.distanceKm.toFixed(1)}km`}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}

          <div className="flex justify-end">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 hover:underline"
            >
              Mở Google Maps (dẫn đường giọng nói) →
            </a>
          </div>
        </div>
      )}

      {/* Technical & Source Metadata */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Cổng &amp; Công suất
          </div>
          <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {station.connectorTypes || (station.vehicleSupport === "SCOOTER" ? "220V" : "CCS2 / Type 2")}
            {station.maxPowerKw ? ` · ${station.maxPowerKw} kW` : ""}
            {station.portCount ? ` · ${station.portCount} cổng` : ""}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Giờ hoạt động
          </div>
          <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {station.openingHours || "24/7 (tham khảo)"}
          </div>
        </div>
      </div>

      {station.amenities && (
        <p className="text-xs text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Ghi chú / Tiện ích:{" "}
          </span>
          {station.amenities}
        </p>
      )}

      {station.ports && station.ports.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Ổ cắm khả dụng ({station.ports.length} ổ)
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {station.ports.map((p) => {
              const idle = p.status === "IDLE";
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {p.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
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
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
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

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
        <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
          Báo cáo tình trạng thực tế (1 chạm)
        </div>
        <input
          id="report-note"
          name="reportNote"
          value={reportNote}
          onChange={(e) => onReportNoteChange(e.target.value)}
          placeholder="Ghi chú nhanh (VD: Xếp hàng 4 xe, trụ 2 lỗi)..."
          aria-label="Ghi chú tình trạng trạm"
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
        />
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onReportStatus("AVAILABLE")}
            className="flex items-center justify-center gap-1 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Trống</span>
          </button>
          <button
            type="button"
            onClick={() => onReportStatus("BUSY")}
            className="flex items-center justify-center gap-1 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-100"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Đang đông</span>
          </button>
          <button
            type="button"
            onClick={() => onReportStatus("BROKEN")}
            className="flex items-center justify-center gap-1 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Bị hỏng</span>
          </button>
        </div>

        {reports.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Cập nhật gần đây từ tài xế
            </div>
            {reports.slice(0, 3).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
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

      {/* Data Source & Last Updated Footer */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
        <span>Nguồn: {formatDataSource(station.dataSource)}</span>
        {updatedText && (
          <span>
            Cập nhật: {new Date(updatedText).toLocaleDateString("vi-VN")}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
      >
        Xem danh sách ({totalDisplayed} điểm)
      </button>
    </div>
  );
}
