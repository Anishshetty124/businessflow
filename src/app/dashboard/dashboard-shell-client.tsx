"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, Box, CalendarDays, Moon, SunMedium, UserCircle2, Users } from "lucide-react";
import { languageOptions, useDashboardLanguage } from "./language";
import { useAppTheme } from "../theme";

type DashboardShellClientProps = {
  shopName: string;
  authenticated: boolean;
  children: React.ReactNode;
};

function navItemClass(active: boolean): string {
  return [
    "flex flex-1 sm:w-1/4 min-h-[54px] flex-col items-center justify-center gap-1 rounded-[1rem] px-2 py-2 text-center transition",
    active
      ? "app-button-primary"
      : "app-button-secondary hover:opacity-95",
  ].join(" ");
}

export default function DashboardShellClient({ shopName, authenticated, children }: DashboardShellClientProps) {
  const pathname = usePathname();
  const { language, setLanguage, text } = useDashboardLanguage();
  const { theme, toggleTheme } = useAppTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const workersHref = authenticated ? "/dashboard/workers" : "/login";
  const attendanceHref = authenticated ? "/dashboard/attendance" : "/login";
  const stockHref = authenticated ? "/dashboard/stock" : "/login";
  const udhaariHref = authenticated ? "/dashboard/udhaari" : "/login";

  return (
    <div className="min-h-screen text-foreground">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-[color-mix(in_srgb,var(--foreground)_10%,transparent)] bg-panel/90 backdrop-blur-xl shadow-[0_8px_24px_color-mix(in_srgb,var(--foreground)_8%,transparent)]">
        <div className="mx-auto flex flex-wrap max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl app-button-primary text-sm font-black tracking-tight shadow-sm">
              BF
            </div>
            <div className="leading-tight hidden sm:block">
              <p className="text-sm font-black tracking-tight text-foreground">BusinessFlow</p>
              <p className="text-[11px] font-medium app-muted">Merchant workspace</p>
            </div>
          </Link>

          <div className="hidden sm:flex items-center gap-2 sm:gap-3">
            <label htmlFor="dashboard-language" className="hidden text-xs font-semibold app-muted sm:block">
              {text.language}
            </label>
            <select
              id="dashboard-language"
              value={language}
              onChange={(event) => setLanguage(event.target.value as "en" | "hi" | "kn")}
              className="h-9 rounded-full app-button-secondary px-3 text-sm font-semibold shadow-sm outline-none"
            >
              {languageOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 items-center gap-2 rounded-full app-button-secondary px-3 text-sm font-semibold shadow-sm"
              aria-label={mounted ? (theme === "dark" ? "Switch to light mode" : "Switch to dark mode") : "Toggle theme"}
            >
              {mounted ? (theme === "dark" ? <SunMedium className="h-4 w-4" /> : <Moon className="h-4 w-4" />) : null}
            </button>
          </div>
          {/* Mobile toggles: visible on small viewports */}
          <div className="sm:hidden flex items-center gap-2">
            <select
              id="dashboard-language-mobile"
              value={language}
              onChange={(event) => setLanguage(event.target.value as "en" | "hi" | "kn")}
              className="h-9 rounded-full app-button-secondary px-2 text-sm font-semibold shadow-sm"
              aria-label="Language"
            >
              {languageOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 items-center gap-2 rounded-full app-button-secondary px-3 text-sm font-semibold shadow-sm"
              aria-label={mounted ? (theme === "dark" ? "Switch to light mode" : "Switch to dark mode") : "Toggle theme"}
            >
              {mounted ? (theme === "dark" ? <SunMedium className="h-4 w-4" /> : <Moon className="h-4 w-4" />) : null}
            </button>
          </div>
          <div className="flex items-center gap-2">
            {authenticated ? (
              <Link
                href="/dashboard/account"
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full app-button-secondary px-3 text-sm font-semibold shadow-sm"
              >
                <UserCircle2 className="h-4 w-4" />
                <span className="hidden sm:inline">{text.account}</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full app-button-secondary px-3 text-sm font-semibold shadow-sm"
                >
                  <span className="hidden sm:inline">{text.login}</span>
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full app-button-primary px-3 text-sm font-semibold shadow-sm"
                >
                  <span className="hidden sm:inline">{text.signup}</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-24">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-[color-mix(in_srgb,var(--foreground)_10%,transparent)] bg-panel/90 p-2.5 backdrop-blur-xl shadow-[0_-12px_32px_color-mix(in_srgb,var(--foreground)_10%,transparent)]">
        <div className="mx-auto flex max-w-6xl items-center gap-2 rounded-[1.35rem] app-surface p-1.5 shadow-sm">
          <Link href={workersHref} className={navItemClass(pathname.startsWith("/dashboard/workers"))}>
            <Users className="h-5 w-5" />
            <span className="text-xs font-semibold">{text.workers}</span>
          </Link>
          <Link href={attendanceHref} className={navItemClass(pathname.startsWith("/dashboard/attendance"))}>
            <CalendarDays className="h-5 w-5" />
            <span className="text-xs font-semibold">{text.attendance}</span>
          </Link>
          <Link href={stockHref} className={navItemClass(pathname.startsWith("/dashboard/stock"))}>
            <Box className="h-5 w-5" />
            <span className="text-xs font-semibold">{text.stock}</span>
          </Link>
          <Link href={udhaariHref} className={navItemClass(pathname.startsWith("/dashboard/udhaari"))}>
            <BarChart3 className="h-5 w-5" />
            <span className="text-xs font-semibold">{text.udhaari}</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
