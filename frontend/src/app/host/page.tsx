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
  X,
  Plus,
  LocateFixed,
  Lock,
  LogOut,
  Radar,
  ExternalLink,
  Check,
} from "lucide-react";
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
  VehicleSupport,
} from "@/lib/api";

export default function HostDashboardPage() {
  const [stations, setStations] = useState<Station[]>([]);
  const [activeSessions, setActiveSessions] = useState<ChargingSession[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [newsLeads, setNewsLeads] = useState<StationNewsLead[]>([]);
  const [agentStatus, setAgentStatus] = useState<AgentStatus | null>(null);
  const [scanningAgent, setScanningAgent] = useState(false);
  const [netRevenue, setNetRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [qrPreview, setQrPreview] = useState<{
    portCode: string;
    dataUrl: string;
    targetUrl: string;
  } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formName, setFormName] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formCity, setFormCity] = useState<"Hanoi" | "HCMC">("Hanoi");
  const [formVehicle, setFormVehicle] = useState<VehicleSupport>("SCOOTER");
  const [formLat, setFormLat] = useState("21.0285");
  const [formLng, setFormLng] = useState("105.8048");
  const [formPrice, setFormPrice] = useState("4000");
  const [formPorts, setFormPorts] = useState("2");
  const [formAmenities, setFormAmenities] = useState("");
  const [saving, setSaving] = useState(false);

  const loadOverview = useCallback(async () => {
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
  }, []);

  const handleHostLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError(null);
    try {
      const res = await api.hostLogin(accessCode.trim());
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
    setAccessCode("");
  };

  useEffect(() => {
    loadOverview();
    const timer = setInterval(loadOverview, 3000);
    return () => clearInterval(timer);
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

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setFormLat(pos.coords.latitude.toFixed(6));
      setFormLng(pos.coords.longitude.toFixed(6));
    });
  };

  const handleCreateHostStation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formAddress.trim()) return;
    setSaving(true);
    try {
      await api.createStation({
        name: formName.trim(),
        address: formAddress.trim(),
        city: formCity,
        lat: parseFloat(formLat) || 21.0285,
        lng: parseFloat(formLng) || 105.8048,
        sourceType: "CHARGEHUB",
        vehicleSupport: formVehicle,
        amenities: formAmenities.trim() || "Có chỗ nghỉ ngơi, ổ cắm 220V",
        pricePerKwhVnd: parseInt(formPrice, 10) || 4000,
        initialPorts: parseInt(formPorts, 10) || 2,
      });
      setShowCreateModal(false);
      setFormName("");
      setFormAddress("");
      setFormAmenities("");
      loadOverview();
    } finally {
      setSaving(false);
    }
  };

  const totalPorts = stations.reduce((acc, s) => acc + s.ports.length, 0);

  if (!loading && !authed) {
    return (
      <main className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Cổng Đối tác Chủ điểm sạc
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Khu vực quản trị điểm sạc và duyệt dữ liệu yêu cầu mã truy cập đối tác.
            </p>
          </div>
          <form onSubmit={handleHostLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mã truy cập Đối tác
              </label>
              <input
                type="password"
                required
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                placeholder="Nhập mã truy cập..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
            </div>
            {authError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">
                {authError}
              </div>
            )}
            <button
              type="submit"
              disabled={loggingIn || !accessCode.trim()}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              {loggingIn ? "Đang xác thực..." : "Đăng nhập Đối tác"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 pb-24 md:pb-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Bảng điều khiển Chủ điểm sạc
          </h1>
          <p className="text-sm text-slate-500">
            Quản lý ổ cắm QR, theo dõi điện năng &amp; giả lập sự cố an toàn
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Thêm điểm sạc mới</span>
          </button>
          <button
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Làm mới</span>
          </button>
          <button
            onClick={handleHostLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">
            Doanh thu ròng (sau hoàn tiền)
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatVnd(netRevenue)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">
            Phiên đang sạc trực tiếp
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {activeSessions.length}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">
            Tổng số điểm / ổ sạc ChargeHub
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {stations.length} điểm • {totalPorts} ổ
          </div>
        </div>
      </div>

      {/* Active Sessions */}
      {activeSessions.length > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Zap className="h-4 w-4 text-emerald-600" />
            <span>Phiên sạc đang chạy ({activeSessions.length})</span>
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {activeSessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {s.portCode} • {s.driverPhone}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums mt-0.5">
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

      {/* Daily Sync Agent & News Leads */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Radar className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Agent quét tin tức &amp; OpenStreetMap (tự chạy 6:00 sáng)
              </h2>
              <p className="text-xs text-slate-500">
                {agentStatus?.lastRunAt
                  ? `Lần quét gần nhất: ${new Date(agentStatus.lastRunAt).toLocaleString("vi-VN")} • +${agentStatus.lastOsmAdded} trạm OSM • +${agentStatus.lastNewsAdded} tin mới`
                  : "Chưa chạy quét thủ công trong phiên này"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {newsLeads.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleApproveAllLeads}
                  disabled={scanningAgent}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Duyệt tất cả ({newsLeads.length})</span>
                </button>
                <button
                  type="button"
                  onClick={handleDismissAllLeads}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Bỏ qua tất cả
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleRunAgentScan}
              disabled={scanningAgent}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${scanningAgent ? "animate-spin" : ""}`}
              />
              <span>{scanningAgent ? "Đang quét..." : "Chạy quét ngay"}</span>
            </button>
          </div>
        </div>

        {newsLeads.length === 0 ? (
          <div className="py-3 text-xs text-slate-500">
            Chưa có tin tức trạm mới chờ duyệt. Bấm &ldquo;Chạy quét ngay&rdquo;
            để agent kiểm tra các bài báo khai trương trạm sạc mới trên Internet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {newsLeads.map((lead) => (
              <div
                key={lead.id}
                className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                      {lead.detectedPlace || "Toàn quốc"}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {lead.publisher}
                    </span>
                  </div>
                  <a
                    href={lead.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-sm font-medium text-slate-900 hover:text-sky-700 hover:underline"
                  >
                    <span className="truncate">{lead.title}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </a>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApproveLead(lead)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Duyệt lên bản đồ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDismissLead(lead.id)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Bỏ qua
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Stations & Ports */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Danh sách điểm sạc &amp; ổ cắm thông minh
        </h2>
        {loading ? (
          <div className="text-sm text-slate-500">Đang tải...</div>
        ) : stations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                Chưa có điểm sạc ChargeHub nào
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Khi tìm được quán cơm, bãi xe hoặc nhà trọ đồng ý hợp tác, bấm nút
                bên dưới để tạo điểm sạc và in tem QR ngay.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm điểm sạc đầu tiên</span>
            </button>
          </div>
        ) : (
          stations.map((st) => (
            <div
              key={st.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {st.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {st.address} • Giá: {formatVnd(st.pricePerKwhVnd)}/kWh
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {st.city}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {st.ports.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {p.label}
                        </div>
                        <div className="text-xs text-slate-500">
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
          ))
        )}
      </section>

      {/* Recent Transactions */}
      {transactions.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Lịch sử giao dịch gần đây
          </h2>
          <div className="divide-y divide-slate-100 text-xs">
            {transactions.slice(0, 8).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between py-2"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    {tx.type === "VIETQR_TOPUP"
                      ? "Nạp VietQR"
                      : "Hoàn tiền thừa"}
                  </span>{" "}
                  <span className="text-slate-500">
                    • {tx.driverPhone} • {tx.referenceCode}
                  </span>
                </div>
                <span
                  className={`font-bold tabular-nums ${
                    tx.type === "VIETQR_TOPUP"
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {tx.type === "VIETQR_TOPUP" ? "+" : "-"}
                  {formatVnd(tx.amountVnd)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create ChargeHub Station Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-host-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onSubmit={handleCreateHostStation}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3
                id="create-host-title"
                className="text-base font-bold text-slate-900"
              >
                Thêm điểm sạc ChargeHub mới
              </h3>
              <button
                type="button"
                aria-label="Đóng hộp thoại"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên quán / Bãi xe / Nhà trọ
              </label>
              <input
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="VD: Quán Cơm Chú Tư"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Địa chỉ chi tiết
              </label>
              <input
                required
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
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
                  value={formCity}
                  onChange={(e) => setFormCity(e.target.value as "Hanoi" | "HCMC")}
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
                  value={formPorts}
                  onChange={(e) => setFormPorts(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Loại xe hỗ trợ
              </label>
              <select
                value={formVehicle}
                onChange={(e) =>
                  setFormVehicle(e.target.value as VehicleSupport)
                }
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
                  value={formLat}
                  onChange={(e) => setFormLat(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kinh độ (Lng)
                </label>
                <input
                  value={formLng}
                  onChange={(e) => setFormLng(e.target.value)}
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
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tiện ích
                </label>
                <input
                  value={formAmenities}
                  onChange={(e) => setFormAmenities(e.target.value)}
                  placeholder="Cơm, trà đá, mái che..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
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
      )}

      {/* QR Sticker Modal */}
      {qrPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-sticker-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3
                id="qr-sticker-title"
                className="text-base font-bold text-slate-900"
              >
                Tem QR dán ổ cắm
              </h3>
              <button
                type="button"
                aria-label="Đóng tem QR"
                onClick={() => setQrPreview(null)}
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
            </div>
            <button
              onClick={() => setQrPreview(null)}
              className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
