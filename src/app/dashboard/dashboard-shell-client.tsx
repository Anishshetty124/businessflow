"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Box, CalendarDays, UserCircle2, Users } from "lucide-react";
import { languageOptions, useDashboardLanguage } from "./language";

type DashboardShellClientProps = {
  shopName: string;
  authenticated: boolean;
  children: React.ReactNode;
};

function navItemClass(active: boolean): string {
  return [
    "flex w-1/4 min-h-[54px] flex-col items-center justify-center gap-1 rounded-[1rem] px-2 py-2 text-center transition",
    active
      ? "bg-slate-950 text-white shadow-sm"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  ].join(" ");
}

export default function DashboardShellClient({ shopName, authenticated, children }: DashboardShellClientProps) {
  const pathname = usePathname();
  const { language, setLanguage, text } = useDashboardLanguage();
  const workersHref = authenticated ? "/dashboard/workers" : "/login";
  const attendanceHref = authenticated ? "/dashboard/attendance" : "/login";
  const stockHref = authenticated ? "/dashboard/stock" : "/login";
  const udhaariHref = authenticated ? "/dashboard/udhaari" : "/login";

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#f3f4f6_100%)] text-slate-900">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-sm font-black tracking-tight text-white shadow-sm">
              BF
            </div>
            <div className="leading-tight">
              <p className="text-sm font-black tracking-tight text-slate-950">BusinessFlow</p>
              <p className="text-[11px] font-medium text-slate-500">Merchant workspace</p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <label htmlFor="dashboard-language" className="hidden text-xs font-semibold text-slate-600 sm:block">
              {text.language}
            </label>
            <select
              id="dashboard-language"
              value={language}
              onChange={(event) => setLanguage(event.target.value as "en" | "hi" | "kn")}
              className="h-9 rounded-full border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 shadow-sm outline-none"
            >
              {languageOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            {authenticated ? (
              <Link
                href="/dashboard/account"
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm"
              >
                <UserCircle2 className="h-4 w-4" />
                {text.account}
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm"
                >
                  {text.login}
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-slate-950 px-3 text-sm font-semibold text-white shadow-sm"
                >
                  {text.signup}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-24">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/90 p-2.5 backdrop-blur-xl shadow-[0_-12px_32px_rgba(15,23,42,0.08)]">
        <div className="mx-auto flex max-w-6xl items-center gap-2 rounded-[1.35rem] border border-slate-200 bg-white p-1.5 shadow-sm">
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
