"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ChargePortWidget } from "@/components/charging/ChargePortWidget";

export default function ChargePortPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-lg px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Đang tải thông tin ổ sạc...
        </main>
      }
    >
      <ChargePortContent />
    </Suspense>
  );
}

function ChargePortContent() {
  const params = useParams<{ portCode: string }>();
  const portCode = decodeURIComponent(params.portCode || "");

  return (
    <main className="mx-auto max-w-lg px-4 py-5 pb-24 space-y-4">
      <Link
        href="/stations"
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Quay lại bản đồ</span>
      </Link>

      <ChargePortWidget portCode={portCode} />
    </main>
  );
}
