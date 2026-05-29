"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Box, CalendarDays, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDashboardLanguage } from "./language";

type DashboardOverviewData = {
  currentDateKey: string;
  workers: Array<{ id: string; name: string; dailyWageRate: number; totalDue: number }>;
  attendance: Array<{ id: string; name: string; present: boolean }>;
  stockItems: Array<{ name: string; count: number }>;
};

type DashboardOverviewClientProps = {
  shopName: string;
  data: DashboardOverviewData;
  authenticated: boolean;
};

function currency(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function SectionCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-sm shadow-slate-200/60">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
    </div>
  );
}

export default function DashboardOverviewClient({ shopName, data, authenticated }: DashboardOverviewClientProps) {
  const { text } = useDashboardLanguage();
  const router = useRouter();
  const [attendanceMap, setAttendanceMap] = useState<Record<string, boolean>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [attendanceMessage, setAttendanceMessage] = useState<string | null>(null);

  useEffect(() => {
    setAttendanceMap(Object.fromEntries(data.attendance.map((entry) => [entry.id, entry.present])));
  }, [data.attendance]);

  async function saveAttendance() {
    setSavingAttendance(true);
    setAttendanceMessage(null);

    try {
      const response = await fetch("/api/attendance/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateKey: data.currentDateKey,
          entries: data.workers.map((worker) => ({
            workerId: worker.id,
            present: attendanceMap[worker.id] ?? true,
          })),
        }),
      });

      const payload = (await response.json()) as
        | { success: true; message: string }
        | { success: false; error: string };

      if (!response.ok || !payload.success) {
        throw new Error(payload.success ? "Unable to save attendance." : payload.error);
      }

      setAttendanceMessage(payload.message);
      router.refresh();
    } catch (error) {
      setAttendanceMessage(error instanceof Error ? error.message : "Unable to save attendance.");
    } finally {
      setSavingAttendance(false);
    }
  }

  const widgets = useMemo(
    () => ({
      attendance: {
        title: text.dashboardAttendanceBoard,
        icon: CalendarDays,
        content: (
          <div className="space-y-3">
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {text.dashboardToday} • {data.currentDateKey}
                </p>
                <p className="text-xs text-slate-500">{text.dashboardAttendanceHelp}</p>
              </div>
              <Link
                href="/dashboard/workers"
                className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-slate-300 bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm"
              >
                {text.attendanceManagement}
              </Link>
            </div>

            {data.attendance.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600">
                {text.dashboardTodayAttendance}
              </div>
            ) : (
              data.attendance.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                  <p className="text-sm font-semibold text-slate-900">{entry.name}</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAttendanceMap((current) => ({ ...current, [entry.id]: true }))}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${attendanceMap[entry.id] ?? true ? "bg-emerald-50 text-emerald-700" : "border border-slate-300 bg-white text-slate-600"}`}
                    >
                      {text.present}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttendanceMap((current) => ({ ...current, [entry.id]: false }))}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${attendanceMap[entry.id] === false ? "bg-rose-50 text-rose-700" : "border border-slate-300 bg-white text-slate-600"}`}
                    >
                      {text.absent}
                    </button>
                  </div>
                </div>
              ))
            )}

            <button
              type="button"
              onClick={() => void saveAttendance()}
              disabled={savingAttendance}
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-70"
            >
              {savingAttendance ? "Saving..." : text.attendanceCalendarSave}
            </button>

            {attendanceMessage ? (
              <p className="text-sm text-slate-600">{attendanceMessage}</p>
            ) : null}
          </div>
        ),
      },
      workers: {
        title: text.dashboardWorkersBoard,
        icon: Users,
        content: (
          <div className="space-y-3">
            {data.workers.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600">
                {authenticated ? text.dashboardNoWorkers : text.dashboardNoWorkers}
              </div>
            ) : (
              data.workers.slice(0, 6).map((worker) => (
                <div key={worker.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{worker.name}</p>
                    <p className="text-xs text-slate-500">{text.dashboardWage}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-700">{currency(worker.totalDue)}</p>
                    <p className="text-xs text-slate-500">{text.dashboardDue}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        ),
      },
      stock: {
        title: text.dashboardStockBoard,
        icon: Box,
        content: (
          <div className="space-y-3">
            {data.stockItems.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600">
                {text.dashboardNoStock}
              </div>
            ) : (
              data.stockItems.slice(0, 6).map((item) => (
                <div key={item.name} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
                  <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                  <p className="text-sm font-semibold text-slate-700">{item.count}</p>
                </div>
              ))
            )}
          </div>
        ),
      },
    }),
    [attendanceMap, attendanceMessage, data.attendance, data.currentDateKey, data.stockItems, data.workers, authenticated, router, savingAttendance, text]
  );

  return (
    <section className="space-y-5">
      <div className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm shadow-slate-200/50">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-700">{text.dashboardToday} • {data.currentDateKey}</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">{shopName}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{text.dashboardSubtitle}</p>
          </div>
        </div>
      </div>

      {!authenticated ? (
        <div className="rounded-3xl border border-sky-200 bg-sky-50 p-5 text-slate-900 shadow-sm shadow-sky-100/60">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-sky-700">Preview mode</p>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Sign in to unlock live worker totals, attendance updates, stock changes, and udhaari controls.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Link href="/login" className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-bold text-white">
              {text.login}
            </Link>
            <Link href="/signup" className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800">
              {text.signup}
            </Link>
          </div>
        </div>
      ) : null}

      <div className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm shadow-slate-200/50">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">{text.dashboardSections}</p>
            <h2 className="mt-1 text-xl font-black text-slate-900">{text.dashboardSections}</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">{text.dashboardCustomizeHelp}</p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {(["attendance", "workers", "stock"] as const).map((key) => {
            const widget = widgets[key];
            const Icon = widget.icon;
            return (
              <div key={key} className="rounded-[1.75rem] border border-slate-200 bg-slate-50/80 p-4">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-900">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">{text.dashboardLive}</p>
                      <h3 className="text-lg font-black text-slate-900">{widget.title}</h3>
                    </div>
                  </div>
                </div>

                {widget.content}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
