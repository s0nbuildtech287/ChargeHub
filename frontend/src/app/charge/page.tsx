"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QrCode, ArrowLeft, Zap } from "lucide-react";

export default function ChargeIndexPage() {
  const router = useRouter();
  const [portCode, setPortCode] = useState("");

  const handleGo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!portCode.trim()) return;
    router.push(`/charge/${encodeURIComponent(portCode.trim().toUpperCase())}`);
  };

  return (
    <main className="mx-auto max-w-md px-4 py-8 space-y-5">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Quay lại bản đồ</span>
      </Link>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <QrCode className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-base font-bold text-slate-900">
              Sạc nhanh qua mã ổ cắm
            </h1>
            <p className="text-xs text-slate-500">
              Quét tem QR trên ổ cắm hoặc nhập mã ổ để bật điện
            </p>
          </div>
        </div>

        <form onSubmit={handleGo} className="space-y-3">
          <div>
            <label
              htmlFor="port-code-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Mã ổ cắm (in dưới mã QR)
            </label>
            <input
              id="port-code-input"
              name="portCode"
              required
              value={portCode}
              onChange={(e) => setPortCode(e.target.value)}
              placeholder="VD: CH-1-P1-A1B2"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-emerald-600"
            />
          </div>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <Zap className="h-4 w-4" />
            <span>Mở trang sạc</span>
          </button>
        </form>
      </section>
    </main>
  );
}
