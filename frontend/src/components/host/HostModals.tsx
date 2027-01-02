"use client";

import { useState } from "react";
import { LocateFixed, X } from "lucide-react";
import { api, VehicleSupport } from "@/lib/api";

interface CreateHostStationModalProps {
  onClose: () => void;
  onCreated: () => void;
}

export function CreateHostStationModal({
  onClose,
  onCreated,
}: CreateHostStationModalProps) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState<"Hanoi" | "HCMC">("Hanoi");
  const [vehicleSupport, setVehicleSupport] =
    useState<VehicleSupport>("SCOOTER");
  const [lat, setLat] = useState("21.0285");
  const [lng, setLng] = useState("105.8048");
  const [price, setPrice] = useState("4000");
  const [ports, setPorts] = useState("2");
  const [amenities, setAmenities] = useState("");
  const [saving, setSaving] = useState(false);

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLat(pos.coords.latitude.toFixed(6));
      setLng(pos.coords.longitude.toFixed(6));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) return;
    setSaving(true);
    try {
      await api.createStation({
        name: name.trim(),
        address: address.trim(),
        city,
        lat: parseFloat(lat) || 21.0285,
        lng: parseFloat(lng) || 105.8048,
        sourceType: "CHARGEHUB",
        vehicleSupport,
        amenities: amenities.trim() || "Có chỗ nghỉ ngơi, ổ cắm 220V",
        pricePerKwhVnd: parseInt(price, 10) || 4000,
        initialPorts: parseInt(ports, 10) || 2,
      });
      onCreated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-host-station-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3
            id="create-host-station-title"
            className="text-base font-bold text-slate-900"
          >
            Đăng ký điểm sạc ChargeHub QR
          </h3>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Tên điểm sạc (Quán / Nhà trọ / Bãi xe)
          </label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="VD: Trà đá Cô Ba - Cổng sau ĐH Bách Khoa"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Địa chỉ chi tiết
          </label>
          <input
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Số nhà, đường, phường/quận..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Thành phố
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value as "Hanoi" | "HCMC")}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            >
              <option value="Hanoi">Hà Nội</option>
              <option value="HCMC">TP.HCM</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Số ổ cắm QR
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={ports}
              onChange={(e) => setPorts(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Loại xe hỗ trợ
          </label>
          <select
            value={vehicleSupport}
            onChange={(e) => setVehicleSupport(e.target.value as VehicleSupport)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
          >
            <option value="SCOOTER">Xe máy điện</option>
            <option value="CAR">Ô tô điện</option>
            <option value="BOTH">Cả hai (Xe máy &amp; Ô tô)</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Vĩ độ (Lat)
            </label>
            <input
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kinh độ (Lng)
            </label>
            <input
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
          <span>Lấy tọa độ GPS hiện tại tại quán</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Giá điện (đ/kWh)
            </label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tiện ích
            </label>
            <input
              value={amenities}
              onChange={(e) => setAmenities(e.target.value)}
              placeholder="Cơm, trà đá, mái che..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>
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
            disabled={saving}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving ? "Đang lưu..." : "Tạo điểm sạc & sinh QR"}
          </button>
        </div>
      </form>
    </div>
  );
}

interface QrStickerModalProps {
  qrPreview: {
    portCode: string;
    dataUrl: string;
    targetUrl: string;
  };
  onClose: () => void;
}

export function QrStickerModal({ qrPreview, onClose }: QrStickerModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-sticker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center space-y-3 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 id="qr-sticker-title" className="text-base font-bold text-slate-900">
            Tem QR dán ổ cắm
          </h3>
          <button
            type="button"
            aria-label="Đóng tem QR"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="rounded-xl border border-slate-200 p-4 space-y-2">
          <div className="text-xs font-bold text-emerald-700">
            CHARGEHUB — QUÉT ĐỂ SẠC
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrPreview.dataUrl}
            alt={qrPreview.portCode}
            className="mx-auto h-48 w-48"
          />
          <div className="text-sm font-bold text-slate-900">
            {qrPreview.portCode}
          </div>
          <div className="text-[11px] text-slate-500 break-all">
            {qrPreview.targetUrl}
          </div>
          <p className="text-[11px] text-slate-500 pt-1">
            Tem này dùng để in dán tại ổ sạc. Khi <strong>Tài xế</strong> quét mã, họ sẽ chuyển tiền sạc qua VietQR vào hệ thống.
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={qrPreview.targetUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded-xl border border-emerald-600 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
          >
            Xem thử trang Tài xế
          </a>
          <button
            onClick={onClose}
            className="flex-1 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
