"use client";

import { useState } from "react";
import { Lock } from "lucide-react";

interface HostLoginGateProps {
  onLogin: (accessCode: string) => Promise<void>;
  error: string | null;
  loading: boolean;
}

export function HostLoginGate({ onLogin, error, loading }: HostLoginGateProps) {
  const [accessCode, setAccessCode] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessCode.trim()) return;
    await onLogin(accessCode.trim());
  };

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
        <form onSubmit={handleSubmit} className="space-y-4">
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
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading || !accessCode.trim()}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
          >
            {loading ? "Đang xác thực..." : "Đăng nhập Đối tác"}
          </button>
        </form>
      </div>
    </main>
  );
}
