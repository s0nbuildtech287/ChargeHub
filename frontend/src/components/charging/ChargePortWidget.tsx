"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Zap,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Power,
  QrCode,
  X,
} from "lucide-react";
import {
  api,
  ChargingSession,
  formatVnd,
  PortItem,
  Station,
  VietQrInitResponse,
} from "@/lib/api";

const PRESET_AMOUNTS = [10000, 20000, 50000];

export function ChargePortWidget({
  portCode,
  onClose,
}: {
  portCode: string;
  onClose?: () => void;
}) {
  const [port, setPort] = useState<PortItem | null>(null);
  const [station, setStation] = useState<Station | null>(null);
  const [driverPhone, setDriverPhone] = useState("");
  const [amount, setAmount] = useState<number>(20000);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  const [qrInit, setQrInit] = useState<VietQrInitResponse | null>(null);
  const [session, setSession] = useState<ChargingSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPort = useCallback(async () => {
    try {
      const res = await api.getPortInfo(portCode);
      setPort(res.port);
      setStation(res.station);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không tải được thông tin ổ sạc"
      );
    } finally {
      setLoading(false);
    }
  }, [portCode]);

  useEffect(() => {
    void loadPort();
  }, [loadPort]);

  useEffect(() => {
    if (!session) return;
    if (session.status !== "ACTIVE" && session.status !== "PENDING_PAYMENT")
      return;
    const timer = setInterval(async () => {
      try {
        const updated = await api.getSession(session.id);
        setSession(updated);
        if (updated.status !== "ACTIVE" && updated.status !== "PENDING_PAYMENT") {
          void loadPort();
          if (updated.driverPhone && updated.driverPhone !== "GUEST") {
            const w = await api.getWallet(updated.driverPhone);
            setWalletBalance(w.balanceVnd);
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [session, loadPort]);

  const handleCreateQr = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.initiateCharge({
        portCode,
        driverPhone: driverPhone.trim() || undefined,
        amountVnd: amount,
      });
      setQrInit(res);
      setSession(res.session);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không tạo được mã thanh toán"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatePayment = async () => {
    if (!qrInit) return;
    setSubmitting(true);
    setError(null);
    try {
      const started = await api.simulateWebhook(qrInit.qrContent);
      setSession(started);
      void loadPort();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kích hoạt sạc thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStopSession = async () => {
    if (!session) return;
    setSubmitting(true);
    try {
      const stopped = await api.stopSession(session.id);
      setSession(stopped);
      void loadPort();
      if (stopped.driverPhone && stopped.driverPhone !== "GUEST") {
        const w = await api.getWallet(stopped.driverPhone);
        setWalletBalance(w.balanceVnd);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không dừng được phiên sạc");
    } finally {
      setSubmitting(false);
    }
  };

  const resetFlow = () => {
    setQrInit(null);
    setSession(null);
    setWalletBalance(null);
    void loadPort();
  };

  if (loading) {
    return (
      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        Đang kết nối tới ổ sạc {portCode}...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {station && port && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {port.portCode}
              </div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                {station.name}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {station.address}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  port.status === "IDLE"
                    ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300"
                    : port.status === "CHARGING"
                      ? "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300"
                      : "bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300"
                }`}
              >
                {port.status === "IDLE"
                  ? "Sẵn sàng"
                  : port.status === "CHARGING"
                    ? "Đang sạc"
                    : port.status === "FAULT"
                      ? "Lỗi ngắt an toàn"
                      : "Bảo trì"}
              </span>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              {port.label} • Tối đa {port.maxPowerWatts}W
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-50 tabular-nums">
              {formatVnd(station.pricePerKwhVnd)}/kWh
            </span>
          </div>
        </section>
      )}

      {/* Step 1: Select amount */}
      {!qrInit && port && (
        <form
          onSubmit={handleCreateQr}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-4"
        >
          <div>
            <label className="block text-sm font-bold text-slate-900 dark:text-slate-50 mb-2">
              Chọn mức nạp sạc nhanh
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {PRESET_AMOUNTS.map((val) => (
                <button
                  type="button"
                  key={val}
                  onClick={() => setAmount(val)}
                  className={`rounded-xl border py-3 text-sm font-bold tabular-nums transition-colors ${
                    amount === val
                      ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {formatVnd(val)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Số điện thoại (không bắt buộc — dùng để hoàn tiền dư vào ví)
            </label>
            <input
              type="tel"
              value={driverPhone}
              onChange={(e) => setDriverPhone(e.target.value)}
              placeholder="VD: 0988123456"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-emerald-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || port.status !== "IDLE"}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:bg-slate-400 dark:disabled:bg-slate-700"
          >
            <QrCode className="h-4 w-4" />
            <span>
              {port.status === "IDLE"
                ? `Tạo mã VietQR (${formatVnd(amount)})`
                : "Ổ sạc hiện không khả dụng"}
            </span>
          </button>
        </form>
      )}

      {/* Step 2: VietQR Display */}
      {qrInit && session?.status === "PENDING_PAYMENT" && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm text-center space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Quét mã VietQR để bật điện
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Mã giao dịch:{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {qrInit.qrContent}
              </span>
            </p>
          </div>

          <div className="mx-auto w-52 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrInit.vietQrImageUrl}
              alt="VietQR Payment"
              className="h-auto w-full object-contain"
            />
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 text-left text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Ngân hàng:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                MB Bank (Quân đội)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Số tài khoản:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                8350132872007
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Chủ tài khoản:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                BUI XUAN SON
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Nội dung CK:</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {qrInit.qrContent}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-2.5 text-[11px] text-emerald-800 dark:text-emerald-300">
            Hệ thống tự động kiểm tra giao dịch MB Bank mỗi 2,5 giây (hoặc bấm nút giả lập bên dưới để test nhanh).
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={resetFlow}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSimulatePayment}
              className="flex-[2] rounded-xl bg-slate-900 dark:bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50"
            >
              Giả lập đã nhận tiền &amp; Bật điện
            </button>
          </div>
        </section>
      )}

      {/* Step 3: Live Charging Telemetry */}
      {session && session.status !== "PENDING_PAYMENT" && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {session.status === "ACTIVE" ? (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  <Zap className="h-4 w-4 animate-pulse" />
                </span>
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              )}
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  {session.status === "ACTIVE"
                    ? "Đang cấp điện"
                    : session.status === "COMPLETED_FULL"
                      ? "Đã tự ngắt vì đầy pin"
                      : session.status === "COMPLETED_BUDGET"
                        ? "Đã dùng hết số tiền nạp"
                        : "Phiên sạc đã kết thúc"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mã phiên #{session.id} • {session.paymentRef}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400">Pin giả lập</div>
              <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {session.simulatedSocPercent}%
              </div>
            </div>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              style={{ width: `${session.simulatedSocPercent}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Công suất</div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
                {session.currentWatts.toFixed(0)} W
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Điện đã nạp</div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
                {session.kwhDelivered.toFixed(3)} kWh
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Đã tiêu thụ</div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
                {formatVnd(session.spentVnd)}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              Đã nạp trước: <strong>{formatVnd(session.prepaidVnd)}</strong>
            </span>
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
              Còn lại:{" "}
              {formatVnd(Math.max(0, session.prepaidVnd - session.spentVnd))}
            </span>
          </div>

          {session.status === "ACTIVE" ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleStopSession}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
            >
              <Power className="h-4 w-4" />
              <span>Dừng sạc &amp; Hoàn tiền dư</span>
            </button>
          ) : (
            <div className="space-y-3">
              {session.refundedVnd > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Wallet className="h-4 w-4" />
                    Đã hoàn tiền thừa: {formatVnd(session.refundedVnd)}
                  </span>
                  {walletBalance !== null && (
                    <span className="font-bold tabular-nums">
                      Ví: {formatVnd(walletBalance)}
                    </span>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={resetFlow}
                className="w-full rounded-xl bg-slate-900 dark:bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-slate-800 dark:hover:bg-emerald-500"
              >
                Sạc lượt mới
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
