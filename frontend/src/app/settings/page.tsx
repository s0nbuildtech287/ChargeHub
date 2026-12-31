"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Car,
  Check,
  Moon,
  Save,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useTheme } from "@/components/ThemeProvider";

interface UserPreferences {
  defaultVehicle: "CAR" | "SCOOTER";
  defaultRadiusKm: number;
  notifyStationStatus: boolean;
  notifyDirectMessage: boolean;
}

const DEFAULT_PREFS: UserPreferences = {
  defaultVehicle: "CAR",
  defaultRadiusKm: 5,
  notifyStationStatus: true,
  notifyDirectMessage: true,
};

export default function SettingsPage() {
  const { user, authLoading, openLoginModal, refreshUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [displayName, setDisplayName] = useState("");
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setDisplayName(user.displayName || "");
      if (user.savedToolConfigJson) {
        try {
          const parsed = JSON.parse(user.savedToolConfigJson);
          setPrefs({ ...DEFAULT_PREFS, ...parsed });
        } catch {
          setPrefs(DEFAULT_PREFS);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      await api.updateMyProfile({
        displayName: displayName.trim() || user.displayName,
        savedToolConfigJson: JSON.stringify(prefs),
      });
      await refreshUser();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] py-12 px-4">
        <div className="mx-auto max-w-3xl h-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] py-16 px-4">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4 shadow-sm">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Settings className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Đăng nhập để mở Cài đặt
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tùy chỉnh tên hiển thị, giao diện Sáng/Tối và cấu hình tìm trạm mặc định của bạn.
          </p>
          <button
            type="button"
            onClick={() => openLoginModal()}
            className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-sm font-bold text-white transition-colors"
          >
            Đăng nhập ngay
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-24 md:pb-12">
      <section className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
              Cài đặt tài khoản
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Quản lý hồ sơ cá nhân, giao diện hiển thị và tùy chọn tìm trạm sạc mặc định.
            </p>
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <User className="w-3.5 h-3.5 text-emerald-600" />
            Về Trang cá nhân
          </Link>
        </div>
      </section>

      <form
        onSubmit={handleSave}
        className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-6 space-y-5"
      >
        {/* Profile Info */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
            <User className="w-4 h-4 text-emerald-600" />
            Thông tin cá nhân
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Tên hiển thị
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Email / Tài khoản
              </label>
              <input
                type="text"
                disabled
                value={user.email}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950/50 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Theme */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
            {theme === "dark" ? (
              <Moon className="w-4 h-4 text-emerald-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
            Giao diện hiển thị
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                if (theme !== "light") toggleTheme();
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition-colors ${
                theme === "light"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              <Sun className="w-4 h-4" />
              Giao diện Sáng (Light)
            </button>
            <button
              type="button"
              onClick={() => {
                if (theme !== "dark") toggleTheme();
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition-colors ${
                theme === "dark"
                  ? "border-emerald-500 bg-emerald-950/60 text-emerald-300"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              <Moon className="w-4 h-4" />
              Giao diện Tối (Dark)
            </button>
          </div>
        </div>

        {/* EV & Map Defaults */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
            <Car className="w-4 h-4 text-emerald-600" />
            Tùy chọn phương tiện &amp; Bản đồ mặc định
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Phương tiện ưu tiên khi chỉ đường
              </label>
              <select
                value={prefs.defaultVehicle}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    defaultVehicle: e.target.value as "CAR" | "SCOOTER",
                  }))
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <option value="CAR">Ô tô điện (VinFast VF)</option>
                <option value="SCOOTER">Xe máy điện (Tránh cao tốc)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Bán kính tìm &ldquo;Gần tôi&rdquo; mặc định
              </label>
              <select
                value={prefs.defaultRadiusKm}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultRadiusKm: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <option value={1}>1 km</option>
                <option value={3}>3 km</option>
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
              </select>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
            <Bell className="w-4 h-4 text-emerald-600" />
            Thông báo &amp; Cộng đồng
          </div>
          <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 text-xs cursor-pointer">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Nhận cập nhật tình trạng trạm sạc đã lưu
            </span>
            <input
              type="checkbox"
              checked={prefs.notifyStationStatus}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, notifyStationStatus: e.target.checked }))
              }
              className="h-4 w-4 accent-emerald-600"
            />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 text-xs cursor-pointer">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Thông báo khi có tin nhắn mới trên Diễn đàn
            </span>
            <input
              type="checkbox"
              checked={prefs.notifyDirectMessage}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, notifyDirectMessage: e.target.checked }))
              }
              className="h-4 w-4 accent-emerald-600"
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-xl border border-rose-200 dark:border-rose-900 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            Đăng xuất tài khoản
          </button>

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Check className="w-4 h-4" />
                Đã lưu thay đổi!
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? "Đang lưu..." : "Lưu cài đặt"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
