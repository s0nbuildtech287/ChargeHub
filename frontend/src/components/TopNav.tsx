"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  MapPin,
  Car,
  Newspaper,
  Calculator,
  LayoutDashboard,
  Search,
  ChevronDown,
  Sun,
  Moon,
  User,
  Menu,
  X,
  LocateFixed,
  Heart,
  MessageSquare,
  Settings,
  LogOut,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useTheme } from "./ThemeProvider";
import { useAuth } from "./AuthProvider";

const LOCATION_OPTIONS = [
  { id: "Hanoi", label: "Hà Nội" },
  { id: "HCMC", label: "TP.HCM" },
  { id: "ALL", label: "Toàn quốc" },
  { id: "NEARBY", label: "Gần tôi" },
];

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { user, openLoginModal, openAccountModal, logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [locationLabel, setLocationLabel] = useState("Hà Nội");
  const [showLocMenu, setShowLocMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const locMenuRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "/" && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setShowLocMenu(false);
        setShowUserMenu(false);
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        locMenuRef.current &&
        !locMenuRef.current.contains(e.target as Node)
      ) {
        setShowLocMenu(false);
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const primaryLinks = [
    { href: "/", label: "Khám phá", icon: Compass, active: pathname === "/" },
    {
      href: "/stations",
      label: "Trạm sạc",
      icon: MapPin,
      active:
        pathname.startsWith("/stations") || pathname.startsWith("/charge"),
    },
    {
      href: "/vehicles",
      label: "Xe điện",
      icon: Car,
      active:
        pathname.startsWith("/vehicles") || pathname.startsWith("/compare"),
    },
    {
      href: "/news",
      label: "Tin tức",
      icon: Newspaper,
      active: pathname.startsWith("/news"),
    },
    {
      href: "/forum",
      label: "Diễn đàn",
      icon: MessageSquare,
      active: pathname.startsWith("/forum"),
    },
    {
      href: "/tools",
      label: "Công cụ",
      icon: Calculator,
      active: pathname.startsWith("/tools"),
    },
  ];

  const mobileLinks = [
    primaryLinks[0],
    primaryLinks[1],
    primaryLinks[2],
    primaryLinks[4],
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setMobileDrawerOpen(false);
    router.push(q ? `/stations?q=${encodeURIComponent(q)}` : "/stations");
  };

  const handleSelectLocation = (opt: (typeof LOCATION_OPTIONS)[number]) => {
    setLocationLabel(opt.label);
    setShowLocMenu(false);
    setMobileDrawerOpen(false);
    if (opt.id === "NEARBY") {
      router.push("/stations?nearby=1");
    } else {
      router.push(`/stations?city=${opt.id}`);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 w-full border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 xl:px-10">
          {/* Left: Brand Logo */}
          <Link href="/" className="shrink-0 focus:outline-none">
            <BrandLogo variant="full" size="md" />
          </Link>

          {/* Center: Desktop Nav */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden lg:flex items-center gap-1.5 xl:gap-2"
          >
            {primaryLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                    item.active
                      ? "bg-slate-900 text-white dark:bg-emerald-600 dark:text-white"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Search, Location Chip, Host, Auth, Theme */}
          <div className="hidden md:flex items-center gap-2">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Tìm trạm, đường..."
                aria-label="Tìm nhanh trạm sạc"
                className={`h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-8 pr-10 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none transition-all focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-950 ${
                  searchFocused ? "w-60 xl:w-80" : "w-44 xl:w-60"
                }`}
              />
              <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                /
              </kbd>
            </form>

            {/* Location Chip */}
            <div ref={locMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowLocMenu((v) => !v)}
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{locationLabel}</span>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>

              {showLocMenu && (
                <div className="absolute right-0 mt-1.5 w-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-lg z-40">
                  {LOCATION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectLocation(opt)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800 hover:text-emerald-700 dark:hover:text-emerald-400"
                    >
                      {opt.id === "NEARBY" ? (
                        <LocateFixed className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/host"
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                pathname.startsWith("/host")
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Đối tác</span>
            </Link>

            {user ? (
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setShowUserMenu((v) => !v)}
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-3 text-xs font-bold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 whitespace-nowrap"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white uppercase">
                    {user.displayName.slice(0, 1)}
                  </span>
                  <span className="max-w-[100px] truncate">
                    {user.displayName}
                  </span>
                  <ChevronDown className="h-3 w-3" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-lg z-40 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        openAccountModal("favorites");
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Heart className="h-3.5 w-3.5 text-rose-500" />
                      <span>Trạm đã lưu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        openAccountModal("reports");
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-sky-500" />
                      <span>Báo cáo của tôi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        openAccountModal("settings");
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Settings className="h-3.5 w-3.5 text-slate-500" />
                      <span>Cài đặt</span>
                    </button>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        void logout();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap"
              >
                <User className="h-3.5 w-3.5" />
                <span>Đăng nhập</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"
              }
              title={
                theme === "dark" ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"
              }
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Mobile Actions */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(true);
              }}
              aria-label="Tìm kiếm"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Đổi giao diện sáng/tối"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-amber-300"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((v) => !v)}
              aria-label="Mở menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 dark:bg-emerald-600 text-white"
            >
              {mobileDrawerOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileDrawerOpen && (
          <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-4 lg:hidden">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm trạm sạc, tên đường, khu vực..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
              />
            </form>

            <div className="grid grid-cols-2 gap-2">
              {primaryLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                      item.active
                        ? "bg-slate-900 text-white dark:bg-emerald-600"
                        : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <Link
                href="/host"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 px-3 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Đối tác</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {LOCATION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectLocation(opt)}
                  className="rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {opt.label}
                </button>
              ))}
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    openAccountModal("favorites");
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>{user.displayName}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    openLoginModal();
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Đăng nhập</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur md:hidden"
      >
        {mobileLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium ${
                item.active
                  ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
