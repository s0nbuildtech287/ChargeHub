"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { Heart, MapPin, MessageSquare, Settings, X } from "lucide-react";
import { api, AppUser, Station, UserReportItem } from "@/lib/api";
import { BrandLogo } from "./BrandLogo";
import { statusBadge } from "./stations/stationBadges";

type AccountTab = "favorites" | "reports" | "settings";

interface AuthContextValue {
  user: AppUser | null;
  authLoading: boolean;
  favoriteIds: number[];
  openLoginModal: (onSuccess?: () => Promise<void> | void) => void;
  requireAuth: (action: () => Promise<void> | void) => void;
  toggleFavorite: (stationId: number) => Promise<boolean | null>;
  openAccountModal: (tab?: AccountTab) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  authLoading: true,
  favoriteIds: [],
  openLoginModal: () => {},
  requireAuth: () => {},
  toggleFavorite: async () => null,
  openAccountModal: () => {},
  refreshUser: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);

  // Login modal state
  const [loginOpen, setLoginOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const pendingActionRef = useRef<(() => Promise<void> | void) | null>(null);

  // Account modal state
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<AccountTab>("favorites");
  const [savedStations, setSavedStations] = useState<Station[]>([]);
  const [myReports, setMyReports] = useState<UserReportItem[]>([]);
  const [editName, setEditName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const syncLegacyFavoritesAndLoad = useCallback(async () => {
    try {
      let legacyIds: number[] = [];
      try {
        const raw = localStorage.getItem("chargehub_favorites");
        if (raw) legacyIds = JSON.parse(raw);
      } catch {
        legacyIds = [];
      }
      if (Array.isArray(legacyIds) && legacyIds.length > 0) {
        const synced = await api.syncMyFavorites(legacyIds);
        setFavoriteIds(synced.stationIds);
        setSavedStations(synced.stations);
        localStorage.removeItem("chargehub_favorites");
      } else {
        const favs = await api.getMyFavorites();
        setFavoriteIds(favs.stationIds);
        setSavedStations(favs.stations);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.getMe();
      if (!res.user) {
        setUser(null);
        setFavoriteIds([]);
        setSavedStations([]);
        return;
      }
      setUser(res.user);
      setEditName(res.user.displayName);
      await syncLegacyFavoritesAndLoad();
    } catch {
      setUser(null);
      setFavoriteIds([]);
      setSavedStations([]);
    } finally {
      setAuthLoading(false);
    }
  }, [syncLegacyFavoritesAndLoad]);

  useEffect(() => {
    const t = setTimeout(() => {
      void refreshUser();
    }, 0);
    return () => clearTimeout(t);
  }, [refreshUser]);

  const openLoginModal = useCallback(
    (onSuccess?: () => Promise<void> | void) => {
      pendingActionRef.current = onSuccess || null;
      setAuthError(null);
      setLoginOpen(true);
    },
    []
  );

  const requireAuth = useCallback(
    (action: () => Promise<void> | void) => {
      if (user) {
        void action();
      } else {
        openLoginModal(action);
      }
    },
    [user, openLoginModal]
  );

  const toggleFavorite = useCallback(
    async (stationId: number): Promise<boolean | null> => {
      if (!user) {
        openLoginModal(async () => {
          const res = await api.toggleMyFavorite(stationId);
          setFavoriteIds((prev) =>
            res.saved
              ? Array.from(new Set([...prev, stationId]))
              : prev.filter((id) => id !== stationId)
          );
        });
        return null;
      }
      const res = await api.toggleMyFavorite(stationId);
      setFavoriteIds((prev) =>
        res.saved
          ? Array.from(new Set([...prev, stationId]))
          : prev.filter((id) => id !== stationId)
      );
      return res.saved;
    },
    [user, openLoginModal]
  );

  const openAccountModal = useCallback(
    (tab: AccountTab = "favorites") => {
      setAccountTab(tab);
      setProfileNotice(null);
      setAccountOpen(true);
      if (tab === "favorites") {
        api
          .getMyFavorites()
          .then((r) => {
            setFavoriteIds(r.stationIds);
            setSavedStations(r.stations);
          })
          .catch(() => {});
      } else if (tab === "reports") {
        api
          .getMyReports()
          .then(setMyReports)
          .catch(() => {});
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setFavoriteIds([]);
    setSavedStations([]);
    setAccountOpen(false);
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError(null);
    try {
      const res =
        mode === "login"
          ? await api.login({ email: email.trim(), password })
          : await api.register({
              email: email.trim(),
              password,
              displayName: displayName.trim() || undefined,
            });
      setUser(res.user);
      setEditName(res.user.displayName);
      setLoginOpen(false);
      setPassword("");
      await syncLegacyFavoritesAndLoad();

      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      if (pending) {
        await pending();
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Không thể xác thực tài khoản."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setSavingProfile(true);
    setProfileNotice(null);
    try {
      const updated = await api.updateMyProfile({ displayName: editName.trim() });
      setUser(updated);
      setProfileNotice("Đã lưu thông tin hồ sơ.");
    } catch (err) {
      setProfileNotice(
        err instanceof Error ? err.message : "Cập nhật thất bại."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        favoriteIds,
        openLoginModal,
        requireAuth,
        toggleFavorite,
        openAccountModal,
        refreshUser,
        logout,
      }}
    >
      {children}

      {/* Login / Register Modal */}
      {loginOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <BrandLogo variant="full" size="sm" />
              <button
                type="button"
                aria-label="Đóng hộp thoại đăng nhập"
                onClick={() => {
                  setLoginOpen(false);
                  pendingActionRef.current = null;
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <h2
                id="auth-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                {mode === "login"
                  ? "Đăng nhập ChargeHub"
                  : "Tạo tài khoản mới"}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Lưu trạm sạc yêu thích, gửi báo cáo tình trạng, lưu cấu hình so sánh xe &amp; tính chi phí.
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setAuthError(null);
                }}
                className={`rounded-lg py-2 transition-colors ${
                  mode === "login"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setAuthError(null);
                }}
                className={`rounded-lg py-2 transition-colors ${
                  mode === "register"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Đăng ký
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Tên hiển thị
                  </label>
                  <input
                    id="auth-name"
                    name="displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="VD: Minh Tuấn"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Email hoặc Tên đăng nhập
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="VD: admin, host1, user1 hoặc name@chargehub.vn"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Mật khẩu (tối thiểu 6 ký tự)
                </label>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-600"
                />
              </div>

              {authError && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/60 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 py-2.5 text-sm font-bold text-white transition-colors"
              >
                {submitting
                  ? "Đang xử lý..."
                  : mode === "login"
                    ? "Đăng nhập & Tiếp tục"
                    : "Tạo tài khoản"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* User Account Modal (Favorites / My Reports / Settings) */}
      {accountOpen && user && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  {user.displayName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setAccountOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => openAccountModal("favorites")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                  accountTab === "favorites"
                    ? "bg-slate-900 dark:bg-emerald-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Heart className="h-3.5 w-3.5" />
                <span>Trạm đã lưu ({favoriteIds.length})</span>
              </button>
              <button
                type="button"
                onClick={() => openAccountModal("reports")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                  accountTab === "reports"
                    ? "bg-slate-900 dark:bg-emerald-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Báo cáo của tôi</span>
              </button>
              <button
                type="button"
                onClick={() => openAccountModal("settings")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                  accountTab === "settings"
                    ? "bg-slate-900 dark:bg-emerald-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Cài đặt</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {accountTab === "favorites" && (
                <>
                  {savedStations.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Chưa có trạm nào được lưu. Bấm biểu tượng tim ở trang Trạm sạc để lưu.
                    </div>
                  ) : (
                    savedStations.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {st.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {st.address}
                          </div>
                        </div>
                        <Link
                          href={`/stations?q=${encodeURIComponent(st.name)}`}
                          onClick={() => setAccountOpen(false)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0"
                        >
                          <MapPin className="h-3 w-3" />
                          <span>Mở</span>
                        </Link>
                      </div>
                    ))
                  )}
                </>
              )}

              {accountTab === "reports" && (
                <>
                  {myReports.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Bạn chưa gửi báo cáo tình trạng trạm nào.
                    </div>
                  ) : (
                    myReports.map((r) => {
                      const b = statusBadge(r.reportedStatus);
                      return (
                        <div
                          key={r.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {r.stationName}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${b.cls}`}
                            >
                              {b.label}
                            </span>
                          </div>
                          {r.note && (
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                              {r.note}
                            </p>
                          )}
                          <div className="text-[11px] text-slate-400">
                            {new Date(r.createdAt).toLocaleString("vi-VN")}
                          </div>
                        </div>
                      );
                    })
                  )}
                </>
              )}

              {accountTab === "settings" && (
                <form onSubmit={handleSaveProfile} className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Tên hiển thị
                    </label>
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  {profileNotice && (
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {profileNotice}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    {savingProfile ? "Đang lưu..." : "Lưu thay đổi"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
