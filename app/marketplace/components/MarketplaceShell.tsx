"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconDashboard,
  IconBox,
  IconTemplate,
  IconListing,
  IconCalendar,
  IconSettings,
  IconSun,
  IconMoon,
} from "./icons";

const NAV_ITEMS = [
  { href: "/marketplace", label: "Dashboard", icon: IconDashboard, exact: true },
  { href: "/marketplace/products", label: "Products", icon: IconBox },
  { href: "/marketplace/templates", label: "Templates", icon: IconTemplate },
  { href: "/marketplace/listings", label: "Listings", icon: IconListing },
  { href: "/marketplace/schedule", label: "Schedule", icon: IconCalendar },
  { href: "/marketplace/settings", label: "Settings", icon: IconSettings },
];

export default function MarketplaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("mp-theme");
    if (stored === "light" || stored === "dark") setTheme(stored);
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    window.localStorage.setItem("mp-theme", next);
  };

  return (
    <div className="mp-shell" data-theme={mounted ? theme : "dark"}>
      <div className="mp-bg-accent" />
      <div className="relative z-10 flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden md:flex w-64 flex-shrink-0 flex-col mp-glass m-3 mr-0 rounded-2xl p-4">
          <Link href="/marketplace" className="flex items-center gap-2.5 px-2 py-2 mb-4">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: "linear-gradient(135deg, var(--accent), var(--accent-2))" }}
            >
              <IconBox className="w-4 h-4 text-white" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                Marketplace
              </div>
              <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                Listing Studio
              </div>
            </div>
          </Link>

          <nav className="flex flex-col gap-1 flex-1">
            {NAV_ITEMS.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`mp-nav-link ${active ? "active" : ""}`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="pt-3 mt-3" style={{ borderTop: "1px solid var(--border)" }}>
            <Link href="/" className="mp-nav-link">
              <span className="text-base leading-none">←</span>
              Ad Creator
            </Link>
            <button onClick={toggleTheme} className="mp-nav-link w-full mt-1 text-left">
              {theme === "dark" ? (
                <IconSun className="w-4 h-4 flex-shrink-0" />
              ) : (
                <IconMoon className="w-4 h-4 flex-shrink-0" />
              )}
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </button>
          </div>
        </aside>

        {/* Mobile top bar */}
        <div className="md:hidden fixed top-0 left-0 right-0 z-20 mp-glass flex items-center justify-between px-4 py-3">
          <Link href="/marketplace" className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, var(--accent), var(--accent-2))" }}
            >
              <IconBox className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
              Marketplace
            </span>
          </Link>
          <button onClick={toggleTheme} className="p-2 rounded-lg" style={{ color: "var(--muted)" }}>
            {theme === "dark" ? <IconSun className="w-4 h-4" /> : <IconMoon className="w-4 h-4" />}
          </button>
        </div>

        {/* Mobile bottom nav */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-20 mp-glass flex items-center justify-around px-2 py-2">
          {NAV_ITEMS.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg"
                style={{ color: active ? "var(--accent)" : "var(--muted)" }}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px]">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Main content */}
        <main className="flex-1 min-w-0 px-4 md:px-6 py-6 pt-20 md:pt-6 pb-20 md:pb-6">
          <div className="max-w-6xl mx-auto mp-fade-up">{children}</div>
        </main>
      </div>
    </div>
  );
}
