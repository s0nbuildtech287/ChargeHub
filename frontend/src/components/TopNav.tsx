"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  MapPin,
  Car,
  Newspaper,
  Calculator,
  LayoutDashboard,
  Zap,
} from "lucide-react";

export function TopNav() {
  const pathname = usePathname();

  const primaryLinks = [
    { href: "/", label: "Khám phá", icon: Compass, active: pathname === "/" },
    {
      href: "/stations",
      label: "Trạm sạc",
      icon: MapPin,
      active: pathname.startsWith("/stations") || pathname.startsWith("/charge"),
    },
    {
      href: "/vehicles",
      label: "Xe điện",
      icon: Car,
      active: pathname.startsWith("/vehicles") || pathname.startsWith("/compare"),
    },
    {
      href: "/news",
      label: "Tin tức",
      icon: Newspaper,
      active: pathname.startsWith("/news"),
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

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Zap className="h-4 w-4 fill-current" />
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              ChargeHub
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {primaryLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    item.active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <Link
            href="/host"
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              pathname.startsWith("/host")
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span>Đối tác</span>
          </Link>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
      >
        {mobileLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium ${
                item.active ? "text-emerald-700 font-semibold" : "text-slate-500"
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
