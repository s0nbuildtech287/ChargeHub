"use client";

import { useState } from "react";
import { AlertTriangle, LocateFixed, X } from "lucide-react";
import { api, FacilityType, Station, VehicleSupport } from "@/lib/api";

const CITY_OPTIONS: Array<{ id: string; label: string; center: [number, number] }> = [
  { id: "Hanoi", label: "Hà Nội", center: [21.0285, 105.8542] },
  { id: "HCMC", label: "TP.HCM", center: [10.7769, 106.7009] },
  { id: "Da Nang", label: "Đà Nẵng", center: [16.0544, 108.2022] },
  { id: "Hai Phong", label: "Hải Phòng", center: [20.8449, 106.6881] },
  { id: "Can Tho", label: "Cần Thơ", center: [10.0452, 105.7469] },
  { id: "Nam Dinh", label: "Nam Định", center: [20.4388, 106.1621] },
  { id: "Việt Nam", label: "Tỉnh/Thành khác", center: [16.0544, 108.2022] },
];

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
  const [city, setCity] = useState<string>("Hanoi");
  const [vehicleSupport, setVehicleSupport] =
    useState<VehicleSupport>("SCOOTER");
  const [facilityType, setFacilityType] =
    useState<FacilityType>("CHARGING");
  const [lat, setLat] = useState("21.0285");
  const [lng, setLng] = useState("105.8048");
  const [pricePerKwh, setPricePerKwh] = useState("4000");
  const [amenities, setAmenities] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [duplicates, setDuplicates] = useState<Station[]>([]);

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const found = CITY_OPTIONS.find((c) => c.id === nextCity);
    if (found) {
      setLat(found.center[0].toFixed(4));
      setLng(found.center[1].toFixed(4));
    }
    setDuplicates([]);
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      onNotify("Trình duyệt không hỗ trợ lấy GPS");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setDuplicates([]);
        onNotify("Đã cập nhật tọa độ GPS hiện tại");
      },
      () => onNotify("Không lấy được quyền GPS")
    );
  };

  const createNow = async () => {
    const found = CITY_OPTIONS.find((c) => c.id === city);
    const center = found ? found.center : [21.0285, 105.8542];
    const parsedLat = parseFloat(lat) || center[0];
    const parsedLng = parseFloat(lng) || center[1];
    const parsedPrice = Math.max(0, parseInt(pricePerKwh, 10) || 4000);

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
        lat: parsedLat,
        lng: parsedLng,
        sourceType: "COMMUNITY",
        vehicleSupport,
        facilityType,
        amenities: finalAmenities,
        pricePerKwhVnd: parsedPrice,
      });
      onCreated(created);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Không thể thêm trạm mới");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) return;

    // Check for existing stations within ~55m before creating
    if (duplicates.length === 0) {
      const found = CITY_OPTIONS.find((c) => c.id === city);
      const center = found ? found.center : [21.0285, 105.8542];
      const parsedLat = parseFloat(lat) || center[0];
      const parsedLng = parseFloat(lng) || center[1];
      const delta = 0.0005;

      setSubmitting(true);
      try {
        const nearby = await api.listStationsViewport({
          minLat: parsedLat - delta,
          maxLat: parsedLat + delta,
          minLng: parsedLng - delta,
          maxLng: parsedLng + delta,
          limit: 5,
        });
        if (nearby.length > 0) {
          setDuplicates(nearby.slice(0, 3));
          setSubmitting(false);
          return;
        }
      } catch {
        // Proceed if duplicate check endpoint fails transiently
      }
    }

    await createNow();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-station-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3
              id="add-station-title"
              className="text-base font-bold text-slate-900 dark:text-slate-50"
            >
              Báo trạm sạc / tủ đổi pin mới
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Dành cho tài xế, chủ đầu tư tư nhân &amp; quản trị viên bổ sung điểm chưa có trên bản đồ
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <label
            htmlFor="new-station-name"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Tên điểm sạc / Quán
          </label>
          <input
            id="new-station-name"
            name="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="VD: Trạm nghỉ sạc WinPower 175 Thanh Bình..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <label
            htmlFor="new-station-address"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Địa chỉ đầy đủ
          </label>
          <input
            id="new-station-address"
            name="address"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="new-station-city"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Tỉnh / Thành phố
            </label>
            <select
              id="new-station-city"
              name="city"
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
            >
              {CITY_OPTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="new-station-vehicle"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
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
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
            >
              <option value="SCOOTER">Xe máy điện</option>
              <option value="CAR">Ô tô điện</option>
              <option value="BOTH">Cả hai</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Loại điểm
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setFacilityType("CHARGING");
                if (pricePerKwh === "9000") setPricePerKwh("4000");
              }}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                facilityType === "CHARGING"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              ⚡ Trạm sạc
            </button>
            <button
              type="button"
              onClick={() => {
                setFacilityType("BATTERY_SWAP");
                if (pricePerKwh === "4000") setPricePerKwh("9000");
              }}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                facilityType === "BATTERY_SWAP"
                  ? "border-violet-600 bg-violet-50 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              🔋 Tủ đổi pin
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label
              htmlFor="new-station-lat"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Vĩ độ (Lat)
            </label>
            <input
              id="new-station-lat"
              name="lat"
              value={lat}
              onChange={(e) => {
                setLat(e.target.value);
                setDuplicates([]);
              }}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label
              htmlFor="new-station-lng"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Kinh độ (Lng)
            </label>
            <input
              id="new-station-lng"
              name="lng"
              value={lng}
              onChange={(e) => {
                setLng(e.target.value);
                setDuplicates([]);
              }}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label
              htmlFor="new-station-price"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Giá (đ/kWh)
            </label>
            <input
              id="new-station-price"
              name="pricePerKwh"
              type="number"
              min={0}
              value={pricePerKwh}
              onChange={(e) => setPricePerKwh(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentGps}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          <span>Lấy tọa độ GPS hiện tại</span>
        </button>

        <div>
          <label
            htmlFor="new-station-amenities"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Tiện ích / Giờ mở cửa (tùy chọn)
          </label>
          <input
            id="new-station-amenities"
            name="amenities"
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
            placeholder="VD: Mở 24/7, 4 ổ sạc nhanh, có võng nghỉ, trà đá"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
          />
        </div>

        {/* 50m Duplicate Warning */}
        {duplicates.length > 0 && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 p-3 text-xs space-y-2">
            <div className="flex items-start gap-2 font-bold text-amber-900 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span>Phát hiện {duplicates.length} điểm đã có trong bán kính ~55m:</span>
            </div>
            <ul className="space-y-1 pl-6 list-disc text-amber-800 dark:text-amber-300">
              {duplicates.map((d) => (
                <li key={d.id}>
                  <span className="font-semibold">{d.name}</span> — {d.address}
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDuplicates([])}
                className="rounded-lg border border-amber-300 dark:border-amber-700 px-2.5 py-1 font-semibold text-amber-900 dark:text-amber-200"
              >
                Kiểm tra lại
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void createNow()}
                className="rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-500"
              >
                Vẫn thêm trạm mới
              </button>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitting ? "Đang kiểm tra..." : "Đăng lên bản đồ"}
          </button>
        </div>
      </form>
    </div>
  );
}
