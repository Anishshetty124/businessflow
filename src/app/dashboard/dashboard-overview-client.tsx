"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Box, CalendarDays, CreditCard, LayoutGrid, Sparkles, Users } from "lucide-react";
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

type PreviewWorkerForm = {
  name: string;
  wage: string;
  openingBalance: string;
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
    <div className="app-surface rounded-2xl p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] app-muted">{label}</p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight app-card-title">{value}</p>
    </div>
  );
}

export default function DashboardOverviewClient({ shopName, data, authenticated }: DashboardOverviewClientProps) {
  const { text } = useDashboardLanguage();
  const router = useRouter();
  const [attendanceMap, setAttendanceMap] = useState<Record<string, boolean>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [attendanceMessage, setAttendanceMessage] = useState<string | null>(null);
  const [previewWorkerForm, setPreviewWorkerForm] = useState<PreviewWorkerForm>({
    name: "",
    wage: "",
    openingBalance: "0",
  });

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
            <div className="flex flex-col gap-3 rounded-2xl app-surface px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold app-card-title">{text.dashboardToday} • {data.currentDateKey}</p>
              </div>
              <Link
                href="/dashboard/attendance"
                className="inline-flex min-h-[42px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 items-center justify-center gap-2 rounded-full app-button-primary px-4 text-sm font-semibold shadow-sm"
              >
                {text.attendanceManagement}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {data.attendance.length === 0 ? (
              <div className="rounded-2xl app-surface-soft px-4 py-4 text-sm app-muted">
                {text.dashboardTodayAttendance}
              </div>
            ) : (
              data.attendance.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-3 rounded-2xl app-surface px-4 py-3">
                  <p className="text-sm font-semibold app-card-title">{entry.name}</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAttendanceMap((current) => ({ ...current, [entry.id]: true }))}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${attendanceMap[entry.id] ?? true ? "bg-emerald-500/20 text-foreground" : "app-button-secondary"}`}
                    >
                      {text.present}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttendanceMap((current) => ({ ...current, [entry.id]: false }))}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${attendanceMap[entry.id] === false ? "bg-rose-500/20 text-foreground" : "app-button-secondary"}`}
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
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl app-button-primary px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
            >
              {savingAttendance ? "Saving..." : text.attendanceCalendarSave}
            </button>
            {attendanceMessage ? (
              <p className="text-sm app-muted">{attendanceMessage}</p>
            ) : null}

            <div className="mt-3 text-sm app-muted">
              <p className="text-xs font-semibold">{text.dashboardToday} • {data.currentDateKey}</p>
              <p className="mt-1">{text.dashboardAttendanceHelp}</p>
            </div>
          </div>
        ),
      },
      workers: {
        title: text.dashboardWorkersBoard,
        icon: Users,
        content: (
          <div className="space-y-3">
            {data.workers.length === 0 ? (
              <div className="rounded-2xl app-surface-soft px-4 py-4 text-sm app-muted">
                {authenticated ? text.dashboardNoWorkers : text.dashboardNoWorkers}
              </div>
            ) : (
              data.workers.slice(0, 6).map((worker) => (
                <div key={worker.id} className="flex items-center justify-between gap-3 rounded-2xl app-surface px-4 py-3">
                  <div>
                    <p className="text-sm font-bold app-card-title">{worker.name}</p>
                    <p className="text-xs app-muted">{text.dashboardWage}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold app-card-title">{currency(worker.totalDue)}</p>
                    <p className="text-xs app-muted">{text.dashboardDue}</p>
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
              <div className="rounded-2xl app-surface-soft px-4 py-4 text-sm app-muted">
                {text.dashboardNoStock}
              </div>
            ) : (
              data.stockItems.slice(0, 6).map((item) => (
                <div key={item.name} className="flex items-center justify-between rounded-2xl app-surface px-4 py-3">
                  <p className="text-sm font-semibold app-card-title">{item.name}</p>
                  <p className="text-sm font-semibold app-card-title">{item.count}</p>
                </div>
              ))
            )}
          </div>
        ),
      },
    }),
    [attendanceMap, attendanceMessage, data.attendance, data.currentDateKey, data.stockItems, data.workers, authenticated, router, savingAttendance, text]
  );

  const featureCards = [
    {
      title: "Worker payroll",
      description: "Track wages, dues, and payouts from a single flow.",
      icon: Users,
    },
    {
      title: "Daily attendance",
      description: "Mark present or absent with one-tap controls.",
      icon: CalendarDays,
    },
    {
      title: "Inventory stock",
      description: "Monitor item counts and opening/closing inventory.",
      icon: LayoutGrid,
    },
    {
      title: "Udhaari ledger",
      description: "Keep customer balances and collections organized.",
      icon: CreditCard,
    },
  ] as const;

  return (
    <section className="space-y-4 sm:space-y-5">
      <div className="rounded-2xl app-surface p-4 sm:rounded-3xl sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-accent-2">{text.dashboardToday} • {data.currentDateKey}</p>
            <h1 className="mt-2 text-2xl font-black tracking-tight app-card-title sm:text-3xl">{shopName}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 app-muted">{text.dashboardSubtitle}</p>
          </div>
        </div>
      </div>

      {!authenticated ? (
        <div className="space-y-4">
          <div className="rounded-2xl app-surface p-4 sm:rounded-3xl sm:p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl app-surface p-2">
                <Sparkles className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] app-muted">Website features</p>
                <h2 className="text-xl font-black app-card-title">Built for fast shop-floor use</h2>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {featureCards.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div key={feature.title} className="rounded-2xl app-surface-soft p-4">
                    <div className="mb-3 inline-flex rounded-2xl app-surface p-2">
                      <Icon className="h-5 w-5 text-foreground" />
                    </div>
                    <p className="text-sm font-semibold app-card-title">{feature.title}</p>
                    <p className="mt-1 text-sm leading-6 app-muted">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-2xl app-surface-soft p-4 sm:rounded-3xl sm:p-5">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-accent-2">Preview mode</p>
              <p className="mt-2 text-sm leading-6 app-muted">
                Sign in to unlock live worker totals, attendance updates, stock changes, and udhaari controls.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Link href="/login" className="inline-flex min-h-[48px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 items-center justify-center rounded-2xl app-button-primary px-4 text-sm font-bold">
                  {text.login}
                </Link>
                <Link href="/signup" className="inline-flex min-h-[48px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 items-center justify-center rounded-2xl app-button-secondary px-4 text-sm font-bold">
                  {text.signup}
                </Link>
              </div>
            </div>

            <div className="rounded-2xl app-surface p-4 sm:rounded-3xl sm:p-5">
              <p className="text-xs font-bold uppercase tracking-[0.22em] app-muted">Worker form preview</p>
              <h3 className="mt-2 text-lg font-black app-card-title">See the worker flow before you sign in</h3>
              <div className="mt-4 grid gap-3">
                <input
                  value={previewWorkerForm.name}
                  onChange={(event) => setPreviewWorkerForm((current) => ({ ...current, name: event.target.value }))}
                  className="h-12 rounded-2xl app-input px-4 text-sm"
                  placeholder="Worker name"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={previewWorkerForm.wage}
                    onChange={(event) => setPreviewWorkerForm((current) => ({ ...current, wage: event.target.value }))}
                    className="h-12 rounded-2xl app-input px-4 text-sm"
                    placeholder="Daily wage"
                    inputMode="numeric"
                  />
                  <input
                    value={previewWorkerForm.openingBalance}
                    onChange={(event) => setPreviewWorkerForm((current) => ({ ...current, openingBalance: event.target.value }))}
                    className="h-12 rounded-2xl app-input px-4 text-sm"
                    placeholder="Opening balance"
                    inputMode="numeric"
                  />
                </div>
                <button
                  type="button"
                  className="inline-flex min-h-[48px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 items-center justify-center rounded-2xl app-button-secondary px-4 text-sm font-bold"
                >
                  Create worker after sign in
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="rounded-2xl app-surface p-4 sm:rounded-3xl sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] app-muted">{text.dashboardSections}</p>
            <h2 className="mt-1 text-xl font-black app-card-title">{text.dashboardSections}</h2>
            <p className="mt-1 text-sm leading-6 app-muted">{text.dashboardCustomizeHelp}</p>
          </div>
        </div>

        <div className="mt-4 space-y-3 sm:space-y-4">
          {(["attendance", "workers", "stock"] as const).map((key) => {
            const widget = widgets[key];
            const Icon = widget.icon;
            return (
              <div key={key} className="rounded-2xl app-surface-soft p-4 sm:rounded-[1.75rem]">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl app-surface p-2 text-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.22em] app-muted">{text.dashboardLive}</p>
                      <h3 className="text-lg font-black app-card-title">{widget.title}</h3>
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
