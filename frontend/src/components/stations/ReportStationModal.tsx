"use client";

import { useState } from "react";
import { LocateFixed, X } from "lucide-react";
import { api, FacilityType, Station, VehicleSupport } from "@/lib/api";

const CITY_CENTERS: Record<"Hanoi" | "HCMC", [number, number]> = {
  Hanoi: [21.0285, 105.8542],
  HCMC: [10.7769, 106.7009],
};

interface ReportStationModalProps {
  onClose: () => void;
  onCreated: (station: Station) => void;
  onNotify: (msg: string) => void;
}

export function ReportStationModal({
  onClose,
  onCreated,
  onNotify,
}: ReportStationModalProps) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState<"Hanoi" | "HCMC">("Hanoi");
  const [vehicleSupport, setVehicleSupport] =
    useState<VehicleSupport>("SCOOTER");
  const [facilityType, setFacilityType] =
    useState<FacilityType>("CHARGING");
  const [lat, setLat] = useState("21.0285");
  const [lng, setLng] = useState("105.8048");
  const [amenities, setAmenities] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      onNotify("Trình duyệt không hỗ trợ lấy GPS");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        onNotify("Đã cập nhật tọa độ GPS hiện tại");
      },
      () => onNotify("Không lấy được quyền GPS")
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) return;
    const center = CITY_CENTERS[city];
    setSubmitting(true);
    try {
      const baseAmenities = amenities.trim();
      const finalAmenities =
        facilityType === "BATTERY_SWAP"
          ? baseAmenities
            ? `${baseAmenities} · Tủ đổi pin`
            : "Tủ đổi pin xe điện"
          : baseAmenities || "Trạm do người dùng đóng góp";

      const created = await api.createStation({
        name: name.trim(),
        address: address.trim(),
        city,
        lat: parseFloat(lat) || center[0],
        lng: parseFloat(lng) || center[1],
        sourceType: "COMMUNITY",
        vehicleSupport,
        facilityType,
        amenities: finalAmenities,
      });
      onCreated(created);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Không thể thêm trạm mới");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-station-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <form
        onSubmit={handleSubmit}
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
            onClick={onClose}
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
            value={name}
            onChange={(e) => setName(e.target.value)}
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
            value={address}
            onChange={(e) => setAddress(e.target.value)}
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
              value={city}
              onChange={(e) => setCity(e.target.value as "Hanoi" | "HCMC")}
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
              value={vehicleSupport}
              onChange={(e) =>
                setVehicleSupport(e.target.value as VehicleSupport)
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            >
              <option value="SCOOTER">Xe máy điện</option>
              <option value="CAR">Ô tô điện</option>
              <option value="BOTH">Cả hai</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Loại điểm
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFacilityType("CHARGING")}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                facilityType === "CHARGING"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              ⚡ Trạm sạc
            </button>
            <button
              type="button"
              onClick={() => setFacilityType("BATTERY_SWAP")}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                facilityType === "BATTERY_SWAP"
                  ? "border-violet-600 bg-violet-50 text-violet-800"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              🔋 Tủ đổi pin
            </button>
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
              value={lat}
              onChange={(e) => setLat(e.target.value)}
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
              value={lng}
              onChange={(e) => setLng(e.target.value)}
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
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
            placeholder="VD: 2 trụ sạc nhanh, có chỗ ngồi mát"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitting ? "Đang đăng..." : "Đăng lên bản đồ"}
          </button>
        </div>
      </form>
    </div>
  );
}
