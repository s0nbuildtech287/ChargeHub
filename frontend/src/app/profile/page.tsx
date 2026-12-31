"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Heart,
  Mail,
  MapPin,
  MessageSquare,
  Navigation,
  Settings,
  Shield,
  Send,
  Trash2,
  User,
  Users,
} from "lucide-react";
import {
  api,
  ConversationSummary,
  DirectMessageItem,
  ForumMember,
  ForumPostItem,
  Station,
  UserReportItem,
} from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";

function roleLabel(role: string) {
  if (role === "ADMIN") return "Quản trị viên";
  if (role === "HOST") return "Chủ điểm sạc";
  return "Tài xế xe điện";
}

function reportBadge(status: string) {
  if (status === "AVAILABLE")
    return { label: "Trống", cls: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300", icon: CheckCircle2 };
  if (status === "BUSY")
    return { label: "Đang đông", cls: "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300", icon: Clock };
  return { label: "Bị hỏng", cls: "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300", icon: AlertTriangle };
}

export default function ProfilePage() {
  const { user, authLoading, openLoginModal } = useAuth();
  const [tab, setTab] = useState<"favorites" | "messages" | "reports" | "posts">("favorites");

  const [favorites, setFavorites] = useState<Station[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [members, setMembers] = useState<ForumMember[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<{ id: number; name: string } | null>(null);
  const [dmMessages, setDmMessages] = useState<DirectMessageItem[]>([]);
  const [dmDraft, setDmDraft] = useState("");
  const [sendingDm, setSendingDm] = useState(false);
  const [reports, setReports] = useState<UserReportItem[]>([]);
  const [myPosts, setMyPosts] = useState<ForumPostItem[]>([]);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setFetching(true);
    });
    Promise.all([
      api.getMyFavorites().catch(() => ({ stationIds: [], stations: [] })),
      api.listConversations().catch(() => []),
      api.listForumMembers().catch(() => []),
      api.getMyReports().catch(() => []),
      api.listForumPosts().catch(() => []),
    ])
      .then(([favRes, convos, mems, reps, allPosts]) => {
        if (cancelled) return;
        setFavorites(favRes.stations || []);
        setConversations(convos || []);
        setMembers(mems || []);
        if (convos && convos.length > 0) {
          setSelectedPartner((prev) =>
            prev ?? { id: convos[0].partnerId, name: convos[0].partnerName }
          );
        }
        setReports(reps || []);
        setMyPosts((allPosts || []).filter((p) => p.authorId === user.id));
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user || tab !== "messages" || !selectedPartner) return;
    let cancelled = false;
    const syncMessages = () => {
      api
        .getConversation(selectedPartner.id)
        .then((list) => {
          if (!cancelled) setDmMessages(list);
        })
        .catch(() => {});
      api
        .listConversations()
        .then((list) => {
          if (!cancelled) setConversations(list);
        })
        .catch(() => {});
    };
    syncMessages();
    const timer = setInterval(syncMessages, 3000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user, tab, selectedPartner]);

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedPartner || !dmDraft.trim() || sendingDm) return;
    setSendingDm(true);
    try {
      const sent = await api.sendDirectMessage(selectedPartner.id, dmDraft.trim());
      setDmMessages((prev) => [...prev, sent]);
      setDmDraft("");
      api.listConversations().then(setConversations).catch(() => {});
    } finally {
      setSendingDm(false);
    }
  };

  const handleRemoveFavorite = async (stationId: number) => {
    try {
      await api.toggleMyFavorite(stationId);
      setFavorites((prev) => prev.filter((s) => s.id !== stationId));
    } catch {
      // ignore
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] py-12 px-4">
        <div className="mx-auto max-w-5xl h-48 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] py-16 px-4">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4 shadow-sm">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Đăng nhập để xem Trang cá nhân
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Quản lý trạm sạc đã lưu, hộp thư tin nhắn, lịch sử báo cáo và bài viết cộng đồng của bạn.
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
      {/* Header Banner */}
      <section className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-2xl font-extrabold flex items-center justify-center shadow-md shrink-0 uppercase">
              {user.displayName.slice(0, 1)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                  {user.displayName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <Shield className="w-3 h-3" />
                  {roleLabel(user.role)}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/forum"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
              Mở Diễn đàn
            </Link>
            <Link
              href="/settings"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:opacity-90"
            >
              <Settings className="w-3.5 h-3.5" />
              Cài đặt tài khoản
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { id: "favorites" as const, label: "Trạm đã lưu", count: favorites.length, icon: Heart, color: "text-rose-500" },
            { id: "messages" as const, label: "Tin nhắn", count: conversations.length, icon: Mail, color: "text-emerald-600" },
            { id: "reports" as const, label: "Báo cáo đã gửi", count: reports.length, icon: FileText, color: "text-sky-600" },
            { id: "posts" as const, label: "Bài viết diễn đàn", count: myPosts.length, icon: MessageSquare, color: "text-amber-600" },
          ].map((stat) => {
            const Icon = stat.icon;
            const active = tab === stat.id;
            return (
              <button
                key={stat.id}
                type="button"
                onClick={() => setTab(stat.id)}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </span>
                  <Icon className={`w-4 h-4 ${stat.color}`} />
                </div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-50 mt-1 tabular-nums">
                  {stat.count}
                </div>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          {fetching ? (
            <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
              Đang tải dữ liệu cá nhân...
            </div>
          ) : tab === "favorites" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  Danh sách trạm sạc &amp; tủ đổi pin đã lưu
                </h2>
                <Link href="/stations" className="text-xs font-semibold text-emerald-600 hover:underline">
                  Tìm thêm trạm →
                </Link>
              </div>
              {favorites.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Bạn chưa lưu trạm sạc nào. Hãy bấm biểu tượng trái tim trên bản đồ trạm sạc để lưu nhanh!
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {favorites.map((st) => (
                    <div
                      key={st.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {st.name}
                        </div>
                        <div className="flex items-start gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                          <span className="line-clamp-2">{st.address || st.city}</span>
                        </div>
                        <div className="flex items-center gap-3 pt-1 text-xs">
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline"
                          >
                            <Navigation className="w-3 h-3" />
                            Chỉ đường
                          </a>
                          <Link
                            href="/stations"
                            className="font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                          >
                            Mở trên bản đồ
                          </Link>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(st.id)}
                        aria-label="Bỏ lưu trạm"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : tab === "messages" ? (
            <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4 min-h-[460px]">
              {/* Left: Recent Conversations & Members */}
              <div className="border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 pb-4 md:pb-0 md:pr-4 space-y-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Hội thoại gần đây
                  </div>
                  {conversations.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Chưa có cuộc trò chuyện nào.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {conversations.map((c) => (
                        <button
                          key={c.partnerId}
                          type="button"
                          onClick={() =>
                            setSelectedPartner({
                              id: c.partnerId,
                              name: c.partnerName,
                            })
                          }
                          className={`w-full text-left rounded-xl border p-2.5 transition-colors ${
                            selectedPartner?.id === c.partnerId
                              ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50"
                              : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {c.partnerName}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {new Date(c.lastAt).toLocaleDateString("vi-VN")}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {c.lastMessage}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {members.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-600" />
                      Nhắn tin cho thành viên
                    </div>
                    <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                      {members.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setSelectedPartner({ id: m.id, name: m.displayName })
                          }
                          className={`w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors truncate ${
                            selectedPartner?.id === m.id
                              ? "bg-slate-900 dark:bg-emerald-600 text-white"
                              : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          {m.displayName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Inline Chat Box */}
              <div className="flex flex-col h-[460px] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/50 dark:bg-slate-950/50">
                {selectedPartner ? (
                  <>
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        {selectedPartner.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          api
                            .getConversation(selectedPartner.id)
                            .then(setDmMessages)
                            .catch(() => {})
                        }
                        className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        Làm mới
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                      {dmMessages.length === 0 ? (
                        <div className="text-center text-xs text-slate-400 pt-10">
                          Hãy gửi lời chào tới {selectedPartner.name}!
                        </div>
                      ) : (
                        dmMessages.map((m) => {
                          const mine = m.senderId === user.id;
                          return (
                            <div
                              key={m.id}
                              className={`flex ${mine ? "justify-end" : "justify-start"}`}
                            >
                              <div
                                className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-xs space-y-1 ${
                                  mine
                                    ? "bg-emerald-600 text-white rounded-br-sm"
                                    : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm"
                                }`}
                              >
                                <div>{m.content}</div>
                                <div
                                  className={`text-[10px] ${
                                    mine ? "text-emerald-100" : "text-slate-400"
                                  }`}
                                >
                                  {new Date(m.createdAt).toLocaleTimeString("vi-VN", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <form
                      onSubmit={handleSendDm}
                      className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-2"
                    >
                      <input
                        type="text"
                        value={dmDraft}
                        onChange={(e) => setDmDraft(e.target.value)}
                        placeholder={`Nhắn tin cho ${selectedPartner.name}...`}
                        className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                      />
                      <button
                        type="submit"
                        disabled={!dmDraft.trim() || sendingDm}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Gửi
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-2">
                    <Mail className="w-8 h-8 opacity-40" />
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Chọn một hội thoại hoặc thành viên bên trái để nhắn tin ngay tại đây
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : tab === "reports" ? (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                Lịch sử báo cáo tình trạng trạm sạc
              </h2>
              {reports.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Bạn chưa gửi báo cáo tình trạng trạm sạc nào.
                </p>
              ) : (
                <div className="space-y-2">
                  {reports.map((r) => {
                    const b = reportBadge(r.reportedStatus);
                    const Icon = b.icon;
                    return (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold ${b.cls}`}>
                              <Icon className="w-3 h-3" />
                              {b.label}
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              Trạm #{r.stationId}
                            </span>
                          </div>
                          {r.note && <p className="text-slate-600 dark:text-slate-400">{r.note}</p>}
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  Bài viết bạn đã đăng trên Diễn đàn
                </h2>
                <Link href="/forum" className="text-xs font-semibold text-emerald-600 hover:underline">
                  Đăng bài mới →
                </Link>
              </div>
              {myPosts.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Bạn chưa đăng bài viết nào trên Diễn đàn.
                </p>
              ) : (
                <div className="space-y-2">
                  {myPosts.map((p) => (
                    <Link
                      key={p.id}
                      href="/forum"
                      className="block rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 hover:border-emerald-400 transition-colors"
                    >
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {p.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-3">
                        <span>{p.likeCount} lượt thích</span>
                        <span>{p.commentCount} bình luận</span>
                        <span>{new Date(p.createdAt).toLocaleDateString("vi-VN")}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
