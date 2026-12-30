"use client";

import { Check, ExternalLink, Radar, RefreshCw } from "lucide-react";
import { AgentStatus, StationNewsLead } from "@/lib/api";

interface HostModerationPanelProps {
  agentStatus: AgentStatus | null;
  newsLeads: StationNewsLead[];
  scanning: boolean;
  onScan: () => void;
  onApproveLead: (lead: StationNewsLead) => void;
  onDismissLead: (leadId: number) => void;
  onApproveAll: () => void;
  onDismissAll: () => void;
}

export function HostModerationPanel({
  agentStatus,
  newsLeads,
  scanning,
  onScan,
  onApproveLead,
  onDismissLead,
  onApproveAll,
  onDismissAll,
}: HostModerationPanelProps) {
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
            <Radar className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              Agent quét tin tức &amp; OpenStreetMap (tự chạy 6:00 sáng)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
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
                onClick={onApproveAll}
                disabled={scanning}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Duyệt tất cả ({newsLeads.length})</span>
              </button>
              <button
                type="button"
                onClick={onDismissAll}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Bỏ qua tất cả
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onScan}
            disabled={scanning}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${scanning ? "animate-spin" : ""}`}
            />
            <span>{scanning ? "Đang quét..." : "Chạy quét ngay"}</span>
          </button>
        </div>
      </div>

      {newsLeads.length === 0 ? (
        <div className="py-3 text-xs text-slate-500 dark:text-slate-400">
          Chưa có tin tức trạm mới chờ duyệt. Bấm &ldquo;Chạy quét ngay&rdquo; để
          agent kiểm tra các bài báo khai trương trạm sạc mới trên Internet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {newsLeads.map((lead) => (
            <div
              key={lead.id}
              className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                    {lead.detectedPlace || "Toàn quốc"}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {lead.publisher}
                  </span>
                </div>
                <a
                  href={lead.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-sky-700 dark:hover:text-sky-400 hover:underline"
                >
                  <span className="truncate">{lead.title}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </a>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApproveLead(lead)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Duyệt lên bản đồ</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDismissLead(lead.id)}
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
  );
}
