"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Heart,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import {
  api,
  ConversationSummary,
  DirectMessageItem,
  ForumCommentItem,
  ForumMember,
  ForumPostItem,
} from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";

const CATEGORIES = [
  { id: "ALL", label: "Tất cả" },
  { id: "KINH_NGHIEM", label: "Kinh nghiệm sạc" },
  { id: "DANH_GIA_XE", label: "Đánh giá xe" },
  { id: "TRAM_SAC", label: "Trạm sạc mới" },
  { id: "HOI_DAP", label: "Hỏi đáp" },
  { id: "HANH_TRINH", label: "Hành trình" },
];

function categoryLabel(cat: string): string {
  return CATEGORIES.find((c) => c.id === cat)?.label || "Cộng đồng";
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function ForumPage() {
  const { user, openLoginModal } = useAuth();

  const [activeTab, setActiveTab] = useState<"POSTS" | "MESSAGES">("POSTS");
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState<ForumPostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  // New Post Form
  const [showNewPost, setShowNewPost] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postCategory, setPostCategory] = useState("KINH_NGHIEM");
  const [postContent, setPostContent] = useState("");
  const [creatingPost, setCreatingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  // Expanded post comments
  const [expandedPostId, setExpandedPostId] = useState<number | null>(null);
  const [commentsMap, setCommentsMap] = useState<Record<number, ForumCommentItem[]>>({});
  const [commentDraft, setCommentDraft] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  // Direct Messaging
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [members, setMembers] = useState<ForumMember[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<{ id: number; name: string } | null>(null);
  const [dmMessages, setDmMessages] = useState<DirectMessageItem[]>([]);
  const [dmDraft, setDmDraft] = useState("");
  const [sendingDm, setSendingDm] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const data = await api.listForumPosts({
        category,
        q: query.trim() || undefined,
      });
      setPosts(data);
    } finally {
      setLoadingPosts(false);
    }
  }, [category, query]);

  useEffect(() => {
    const t = setTimeout(loadPosts, 150);
    return () => clearTimeout(t);
  }, [loadPosts]);

  const loadInbox = useCallback(async () => {
    if (!user) return;
    try {
      const [convos, mems] = await Promise.all([
        api.listConversations(),
        api.listForumMembers(),
      ]);
      setConversations(convos);
      setMembers(mems);
    } catch {
      // ignore if unauthenticated
    }
  }, [user]);

  useEffect(() => {
    if (activeTab !== "MESSAGES" || !user) return;
    let cancelled = false;
    Promise.all([api.listConversations(), api.listForumMembers()])
      .then(([convos, mems]) => {
        if (cancelled) return;
        setConversations(convos);
        setMembers(mems);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeTab, user]);

  const loadConversationWith = useCallback(
    async (partnerId: number) => {
      if (!user) return;
      try {
        const list = await api.getConversation(partnerId);
        setDmMessages(list);
      } catch {
        setDmMessages([]);
      }
    },
    [user]
  );

  useEffect(() => {
    if (!selectedPartner || !user || activeTab !== "MESSAGES") return;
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
  }, [selectedPartner, user, activeTab]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openLoginModal();
      return;
    }
    setPostError(null);
    setCreatingPost(true);
    try {
      const created = await api.createForumPost({
        title: postTitle,
        content: postContent,
        category: postCategory,
      });
      setPosts((prev) => [created, ...prev]);
      setPostTitle("");
      setPostContent("");
      setShowNewPost(false);
    } catch (err) {
      setPostError(err instanceof Error ? err.message : "Không thể đăng bài.");
    } finally {
      setCreatingPost(false);
    }
  };

  const handleToggleComments = async (postId: number) => {
    if (expandedPostId === postId) {
      setExpandedPostId(null);
      return;
    }
    setExpandedPostId(postId);
    try {
      const detail = await api.getForumPost(postId);
      setCommentsMap((prev) => ({ ...prev, [postId]: detail.comments }));
    } catch {
      // ignore
    }
  };

  const handleLike = async (postId: number) => {
    if (!user) {
      openLoginModal();
      return;
    }
    try {
      const updated = await api.likeForumPost(postId);
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
    } catch {
      // ignore
    }
  };

  const handleAddComment = async (postId: number) => {
    if (!user) {
      openLoginModal();
      return;
    }
    if (!commentDraft.trim() || sendingComment) return;
    setSendingComment(true);
    try {
      const created = await api.addForumComment(postId, commentDraft.trim());
      setCommentsMap((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), created],
      }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p
        )
      );
      setCommentDraft("");
    } finally {
      setSendingComment(false);
    }
  };

  const startDirectMessage = (partnerId: number, partnerName: string) => {
    if (!user) {
      openLoginModal();
      return;
    }
    if (partnerId === user.id) return;
    setSelectedPartner({ id: partnerId, name: partnerName });
    setActiveTab("MESSAGES");
  };

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openLoginModal();
      return;
    }
    if (!selectedPartner || !dmDraft.trim() || sendingDm) return;
    setSendingDm(true);
    try {
      const sent = await api.sendDirectMessage(selectedPartner.id, dmDraft.trim());
      setDmMessages((prev) => [...prev, sent]);
      setDmDraft("");
      loadInbox();
    } finally {
      setSendingDm(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-24 md:pb-12">
      {/* Header */}
      <section className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Cộng đồng Xe điện Việt Nam
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
              Diễn đàn &amp; Nhắn tin Tài xế
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Đăng bài chia sẻ kinh nghiệm sạc, bình luận đánh giá xe VinFast và nhắn tin trực tiếp giữa các thành viên.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("POSTS")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === "POSTS"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Bài viết ({posts.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openLoginModal();
                  return;
                }
                setActiveTab("MESSAGES");
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === "MESSAGES"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              }`}
            >
              <Mail className="w-4 h-4" />
              Tin nhắn
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-6">
        {activeTab === "POSTS" ? (
          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
            {/* Sidebar */}
            <aside className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 lg:sticky lg:top-20">
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    openLoginModal();
                    return;
                  }
                  setShowNewPost((v) => !v);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 px-4 text-xs font-bold transition-colors"
              >
                <Plus className="w-4 h-4" />
                Đăng bài viết mới
              </button>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm bài viết, tác giả..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Chủ đề thảo luận
                </div>
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      category === c.id
                        ? "bg-slate-900 dark:bg-emerald-600 text-white"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </aside>

            {/* Posts Feed */}
            <div className="space-y-4">
              {showNewPost && (
                <form
                  onSubmit={handleCreatePost}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-300 dark:border-emerald-800 p-5 space-y-3.5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      Tạo bài viết mới
                    </h2>
                    <select
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      {CATEGORIES.filter((c) => c.id !== "ALL").map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="Tiêu đề bài viết (tối thiểu 5 ký tự)..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                  />
                  <textarea
                    required
                    rows={4}
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Chia sẻ kinh nghiệm sạc, đánh giá xe, trạm mới phát hiện hoặc câu hỏi của bạn..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                  />
                  {postError && (
                    <p className="text-xs font-semibold text-rose-600">{postError}</p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewPost(false)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={creatingPost}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {creatingPost ? "Đang đăng..." : "Đăng bài"}
                    </button>
                  </div>
                </form>
              )}

              {loadingPosts ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-36 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
                    />
                  ))}
                </div>
              ) : posts.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  Chưa có bài viết nào phù hợp. Hãy là người đầu tiên đăng bài!
                </div>
              ) : (
                posts.map((post) => {
                  const isExpanded = expandedPostId === post.id;
                  const comments = commentsMap[post.id] || [];
                  const isMine = user?.id === post.authorId;

                  return (
                    <article
                      key={post.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center">
                            {post.authorName.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {post.authorName}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatTime(post.createdAt)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            {categoryLabel(post.category)}
                          </span>
                          {!isMine && (
                            <button
                              type="button"
                              onClick={() =>
                                startDirectMessage(post.authorId, post.authorName)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-600 transition-colors"
                            >
                              <Mail className="w-3 h-3" />
                              Nhắn tin
                            </button>
                          )}
                        </div>
                      </div>

                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
                        {post.title}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                        {post.content}
                      </p>

                      <div className="flex items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleLike(post.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 transition-colors"
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span>{post.likeCount} Thích</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleComments(post.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{post.commentCount} Bình luận</span>
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                          {comments.length > 0 ? (
                            <div className="space-y-2">
                              {comments.map((cm) => (
                                <div
                                  key={cm.id}
                                  className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 px-3.5 py-2.5 text-xs space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-900 dark:text-slate-100">
                                      {cm.authorName}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] text-slate-400">
                                        {formatTime(cm.createdAt)}
                                      </span>
                                      {user?.id !== cm.authorId && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            startDirectMessage(cm.authorId, cm.authorName)
                                          }
                                          className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                                        >
                                          Nhắn tin
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  <p className="text-slate-700 dark:text-slate-300">
                                    {cm.content}
                                  </p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400">
                              Chưa có bình luận nào.
                            </p>
                          )}

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={commentDraft}
                              onChange={(e) => setCommentDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddComment(post.id);
                                }
                              }}
                              placeholder={
                                user
                                  ? "Viết bình luận của bạn..."
                                  : "Đăng nhập để bình luận..."
                              }
                              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                            />
                            <button
                              type="button"
                              disabled={sendingComment}
                              onClick={() => handleAddComment(post.id)}
                              className="rounded-xl bg-slate-900 dark:bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
                            >
                              Gửi
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          /* Direct Messaging Tab */
          <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[540px]">
            {/* Left Conversation & Member List */}
            <div className="border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-4 space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-emerald-600" />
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
                        className={`w-full text-left rounded-xl p-2.5 transition-colors ${
                          selectedPartner?.id === c.partnerId
                            ? "bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {c.partnerName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {c.lastMessage}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  Thành viên cộng đồng
                </div>
                <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setSelectedPartner({ id: m.id, name: m.displayName })
                      }
                      className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        selectedPartner?.id === m.id
                          ? "bg-slate-900 dark:bg-emerald-600 text-white"
                          : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="truncate">{m.displayName}</span>
                      <UserCheck className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Chat Thread */}
            <div className="flex flex-col h-[540px]">
              {selectedPartner ? (
                <>
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div className="font-bold text-sm text-slate-900 dark:text-slate-50">
                      {selectedPartner.name}
                    </div>
                    <button
                      type="button"
                      onClick={() => loadConversationWith(selectedPartner.id)}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Làm mới
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/50 dark:bg-slate-950/50">
                    {dmMessages.length === 0 ? (
                      <div className="text-center text-xs text-slate-400 pt-10">
                        Hãy gửi lời chào tới {selectedPartner.name}!
                      </div>
                    ) : (
                      dmMessages.map((m) => {
                        const mine = m.senderId === user?.id;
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
                                {formatTime(m.createdAt)}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <form
                    onSubmit={handleSendDm}
                    className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2"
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
                  <Mail className="w-10 h-10 opacity-40" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    Chọn một thành viên ở cột bên trái để bắt đầu nhắn tin
                  </p>
                  <p className="text-xs">
                    Hoặc bấm nút &ldquo;Nhắn tin&rdquo; ngay dưới bài viết của tài xế bạn muốn liên hệ.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
