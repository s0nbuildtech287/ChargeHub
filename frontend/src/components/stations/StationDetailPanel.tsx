"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Heart,
  Navigation,
  X,
} from "lucide-react";
import { CrowdStatus, formatVnd, Station, StatusReport } from "@/lib/api";
import { sourceLabel, statusBadge, vehicleLabel } from "./stationBadges";

interface StationDetailPanelProps {
  station: Station;
  reports: StatusReport[];
  isFavorite: boolean;
  totalDisplayed: number;
  reportNote: string;
  onReportNoteChange: (val: string) => void;
  onReportStatus: (status: CrowdStatus) => void;
  onToggleFavorite: (id: number) => void;
  onClose: () => void;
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
  onClose,
}: StationDetailPanelProps) {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
            <span
              className={`rounded px-2 py-0.5 text-xs font-semibold ${
                sourceLabel(station.sourceType).cls
              }`}
            >
              {sourceLabel(station.sourceType).text}
            </span>
            <span
              className={`rounded border px-2 py-0.5 text-xs font-medium ${
                statusBadge(station.crowdStatus).cls
              }`}
            >
              {statusBadge(station.crowdStatus).label}
            </span>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              {vehicleLabel(station.vehicleSupport)}
            </span>
          </div>
          <h2 className="text-base font-bold text-slate-900">{station.name}</h2>
          <p className="text-xs text-slate-600 mt-0.5">{station.address}</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleFavorite(station.id)}
            aria-label="Lưu trạm yêu thích"
            className={`rounded-lg p-1.5 ${
              isFavorite
                ? "text-rose-600 bg-rose-50"
                : "text-slate-400 hover:bg-slate-100"
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
          </button>
          <button
            type="button"
            onClick={onClose}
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
            {station.sourceType === "CHARGEHUB"
              ? "Giá sạc: "
              : "Giá tham khảo: "}
          </span>
          <span className="font-bold text-slate-900 tabular-nums">
            {formatVnd(station.pricePerKwhVnd)}/kWh
          </span>
        </div>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 font-semibold text-sky-700 hover:underline"
        >
          <Navigation className="h-3.5 w-3.5" />
          <span>Chỉ đường</span>
        </a>
      </div>

      {station.amenities && (
        <p className="text-xs text-slate-600">
          <span className="font-semibold text-slate-800">Tiện ích: </span>
          {station.amenities}
        </p>
      )}

      {station.ports && station.ports.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-900">
            Ổ cắm khả dụng ({station.ports.length} ổ)
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {station.ports.map((p) => {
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
          onChange={(e) => onReportNoteChange(e.target.value)}
          placeholder="Ghi chú nhanh (VD: Xếp hàng 4 xe, trụ 2 lỗi)..."
          aria-label="Ghi chú tình trạng trạm"
          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
        />
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onReportStatus("AVAILABLE")}
            className="flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Trống</span>
          </button>
          <button
            type="button"
            onClick={() => onReportStatus("BUSY")}
            className="flex items-center justify-center gap-1 rounded-lg border border-amber-200 bg-amber-50 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Đang đông</span>
          </button>
          <button
            type="button"
            onClick={() => onReportStatus("BROKEN")}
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
        onClick={onClose}
        className="w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
      >
        Xem danh sách ({totalDisplayed} điểm trong vùng xem)
      </button>
    </div>
  );
}
