"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Zap,
  Wrench,
  AlertOctagon,
  Power,
  QrCode,
  RefreshCw,
  Plus,
  LogOut,
  Search,
  Activity,
  CheckCircle2,
  Wallet,
  Building2,
} from "lucide-react";
import { HostLoginGate } from "@/components/host/HostLoginGate";
import { useAuth } from "@/components/AuthProvider";
import {
  CreateHostStationModal,
  QrStickerModal,
} from "@/components/host/HostModals";
import {
  AgentStatus,
  api,
  ChargingSession,
  formatVnd,
  getHostToken,
  setHostToken,
  Station,
  StationNewsLead,
  TransactionRecord,
} from "@/lib/api";

export default function HostDashboardPage() {
  const { user, logout } = useAuth();
  const [stations, setStations] = useState<Station[]>([]);
  const [activeSessions, setActiveSessions] = useState<ChargingSession[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [newsLeads, setNewsLeads] = useState<StationNewsLead[]>([]);
  const [agentStatus, setAgentStatus] = useState<AgentStatus | null>(null);
  const [scanningAgent, setScanningAgent] = useState(false);
  const [netRevenue, setNetRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [qrPreview, setQrPreview] = useState<{
    portCode: string;
    dataUrl: string;
    targetUrl: string;
  } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [stationSearch, setStationSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);

  const loadOverview = useCallback(async () => {
    if (user && user.role === "DRIVER") {
      setHostToken(null);
      setAuthed(false);
      setLoading(false);
      return;
    }
    const token = getHostToken();
    if (!token) {
      setAuthed(false);
      setLoading(false);
      return;
    }
    try {
      const data = await api.getHostOverview();
      setStations(data.stations);
      setActiveSessions(data.activeSessions);
      setTransactions(data.recentTransactions);
      setNetRevenue(data.netRevenueVnd);
      setNewsLeads(data.newsLeads || []);
      setAgentStatus(data.agentStatus || null);
      setAuthed(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("401") || msg.toLowerCase().includes("unauthorized")) {
        setHostToken(null);
        setAuthed(false);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  const handleHostLogin = async (code: string) => {
    setLoggingIn(true);
    setAuthError(null);
    try {
      const res = await api.hostLogin(code);
      setHostToken(res.token);
      setAuthed(true);
      setLoading(true);
      await loadOverview();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Mã truy cập không hợp lệ."
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleHostLogout = () => {
    setHostToken(null);
    setAuthed(false);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void loadOverview();
    }, 0);
    const timer = setInterval(loadOverview, 3000);
    return () => {
      clearTimeout(t);
      clearInterval(timer);
    };
  }, [loadOverview]);

  useEffect(() => {
    if (!showCreateModal && !qrPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowCreateModal(false);
        setQrPreview(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCreateModal, qrPreview]);

  const openQrSticker = async (portCode: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const targetUrl = `${origin}/charge/${portCode}`;
    const dataUrl = await QRCode.toDataURL(targetUrl, { width: 260, margin: 2 });
    setQrPreview({ portCode, dataUrl, targetUrl });
  };

  const handleToggleMaintenance = async (
    portCode: string,
    currentlyMaint: boolean
  ) => {
    await api.toggleMaintenance(portCode, !currentlyMaint);
    loadOverview();
  };

  const handleSimulateFault = async (portCode: string) => {
    await api.simulateFault(portCode, true);
    loadOverview();
  };

  const handleStopSession = async (sessionId: number) => {
    await api.hostStopSession(sessionId);
    loadOverview();
  };

  const handleRunAgentScan = async () => {
    setScanningAgent(true);
    try {
      const status = await api.runAgentScan();
      setAgentStatus(status);
      await loadOverview();
    } finally {
      setScanningAgent(false);
    }
  };

  const handleApproveLead = async (lead: StationNewsLead) => {
    await api.approveLead(lead.id, {
      name: lead.title.slice(0, 75),
      address: lead.detectedPlace || "Việt Nam",
      city: lead.detectedPlace || "Toàn quốc",
      vehicleSupport: "BOTH",
    });
    loadOverview();
  };

  const handleDismissLead = async (leadId: number) => {
    await api.dismissLead(leadId);
    loadOverview();
  };

  const handleApproveAllLeads = async () => {
    setScanningAgent(true);
    try {
      await api.approveAllLeads();
      await loadOverview();
    } finally {
      setScanningAgent(false);
    }
  };

  const handleDismissAllLeads = async () => {
    await api.dismissAllLeads();
    loadOverview();
  };

  const totalPorts = stations.reduce((acc, s) => acc + (s.ports?.length || 0), 0);
  const availablePorts = stations.reduce(
    (acc, s) =>
      acc + (s.ports || []).filter((p) => p.status === "IDLE" || p.status === "CHARGING").length,
    0
  );
  const readinessPct =
    totalPorts > 0 ? Math.round((availablePorts / totalPorts) * 100) : 100;

  const filteredStations = stations.filter((st) => {
    const q = stationSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      st.name.toLowerCase().includes(q) ||
      (st.address || "").toLowerCase().includes(q) ||
      (st.city || "").toLowerCase().includes(q)
    );
  });

  if (user && user.role === "DRIVER") {
    return (
      <main className="min-h-[75vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            Khu vực dành riêng cho Chủ điểm sạc
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Bạn đang đăng nhập tài khoản Tài xế (<strong>{user.displayName}</strong>).
            Cổng Đối tác chỉ dành cho Chủ đầu tư điểm sạc (<code>HOST</code>) hoặc Quản trị viên.
          </p>
          <div className="flex gap-2 pt-1">
            <Link
              href="/stations"
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Về bản đồ trạm sạc
            </Link>
            <button
              type="button"
              onClick={async () => {
                setHostToken(null);
                await logout();
              }}
              className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              Đăng xuất Tài xế
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!loading && !authed) {
    return (
      <HostLoginGate
        onLogin={handleHostLogin}
        error={authError}
        loading={loggingIn}
      />
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mb-1.5">
            <Activity className="h-3 w-3" />
            <span>Cổng Vận Hành Đối Tác</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            Bảng điều khiển Chủ điểm sạc
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Theo dõi doanh thu, giám sát phiên sạc trực tiếp và quản lý tem QR từng ổ cắm
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm điểm sạc mới</span>
          </button>
          <button
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Làm mới</span>
          </button>
          <button
            onClick={handleHostLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* 4-Card Executive KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Doanh thu ròng (sau hoàn tiền)
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatVnd(netRevenue)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {transactions.length} giao dịch gần đây
            </div>
          </div>
          <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400">
            <Wallet className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Phiên đang sạc trực tiếp
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
              {activeSessions.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Giám sát công suất theo thời gian thực
            </div>
          </div>
          <div className="rounded-xl bg-sky-500/10 p-2.5 text-sky-600 dark:text-sky-400">
            <Zap className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Điểm sạc đang quản lý
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
              {stations.length} điểm
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {totalPorts} ổ cắm thông minh đã cấu hình
            </div>
          </div>
          <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-600 dark:text-violet-400">
            <Building2 className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tỷ lệ cổng sẵn sàng
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
              {readinessPct}%
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {availablePorts}/{totalPorts} cổng đang hoạt động tốt
            </div>
          </div>
          <div className="rounded-xl bg-teal-500/10 p-2.5 text-teal-600 dark:text-teal-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Active Sessions */}
      {activeSessions.length > 0 && (
        <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30 p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <Zap className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Phiên sạc đang chạy ({activeSessions.length})</span>
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {activeSessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    {s.portCode} • {s.driverPhone}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {s.currentWatts.toFixed(0)}W • {s.kwhDelivered.toFixed(3)} kWh •{" "}
                    {formatVnd(s.spentVnd)} / {formatVnd(s.prepaidVnd)}
                  </div>
                </div>
                <button
                  onClick={() => handleStopSession(s.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>Ngắt</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main 2-Column Workspace: Stations/Ports (Left) + Transactions (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Điểm sạc &amp; Ổ cắm thông minh ({filteredStations.length})
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={stationSearch}
                onChange={(e) => {
                  setStationSearch(e.target.value);
                  setVisibleCount(12);
                }}
                placeholder="Tìm tên điểm sạc, địa chỉ..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-sm text-slate-500 dark:text-slate-400">Đang tải dữ liệu trạm...</div>
          ) : filteredStations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  Chưa có điểm sạc nào phù hợp
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Bấm nút bên dưới để tạo điểm sạc mới và xuất tem QR cho từng ổ cắm.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                <span>Thêm điểm sạc mới</span>
              </button>
            </div>
          ) : (
            <>
              {filteredStations.slice(0, visibleCount).map((st) => (
                <div
                  key={st.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-50 truncate">
                          {st.name}
                        </h3>
                        <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                          {(st.ports || []).length} ổ sạc
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {st.address} • Giá: {formatVnd(st.pricePerKwhVnd)}/kWh
                      </p>
                    </div>
                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {st.city}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {st.ports.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                          {p.label}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {p.portCode} • {p.currentWatts.toFixed(0)}W
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          p.status === "IDLE"
                            ? "bg-emerald-50 text-emerald-700"
                            : p.status === "CHARGING"
                              ? "bg-sky-50 text-sky-700"
                              : p.status === "FAULT"
                                ? "bg-red-50 text-red-700"
                                : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/charge/${p.portCode}`}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Mở trang sạc
                      </Link>
                      <button
                        onClick={() => openQrSticker(p.portCode)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>In tem QR</span>
                      </button>
                      <button
                        onClick={() =>
                          handleToggleMaintenance(
                            p.portCode,
                            p.status === "MAINTENANCE" || p.status === "FAULT"
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        <span>
                          {p.status === "MAINTENANCE" || p.status === "FAULT"
                            ? "Mở lại"
                            : "Bảo trì"}
                        </span>
                      </button>
                      {p.status === "CHARGING" && (
                        <button
                          onClick={() => handleSimulateFault(p.portCode)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <AlertOctagon className="h-3.5 w-3.5" />
                          <span>Giả lập quá tải</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
              ))}
              {filteredStations.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 12)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Xem thêm ({filteredStations.length - visibleCount} điểm sạc còn lại)
                </button>
              )}
            </>
          )}
        </section>

        {/* Right Column: Recent Transactions */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 lg:sticky lg:top-20">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            Lịch sử giao dịch gần đây
          </h2>
          {transactions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              Chưa có giao dịch VietQR nào được ghi nhận.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {transactions.slice(0, 10).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {tx.type === "VIETQR_TOPUP"
                        ? "Nạp VietQR"
                        : "Hoàn tiền thừa"}
                    </span>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tx.driverPhone} • {tx.referenceCode}
                    </div>
                  </div>
                  <span
                    className={`font-bold tabular-nums ${
                      tx.type === "VIETQR_TOPUP"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {tx.type === "VIETQR_TOPUP" ? "+" : "-"}
                    {formatVnd(tx.amountVnd)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {showCreateModal && (
        <CreateHostStationModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            loadOverview();
          }}
        />
      )}

      {qrPreview && (
        <QrStickerModal
          qrPreview={qrPreview}
          onClose={() => setQrPreview(null)}
        />
      )}
    </main>
  );
}
