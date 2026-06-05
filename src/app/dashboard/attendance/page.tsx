"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useDashboardLanguage } from "../language";

type Worker = { id: string; name: string; dailyWageRate?: number };

type AttendanceState = Record<string, boolean>;

function toDateKey(date: Date): string {
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 10);
}
 
function addDays(dateKey: string, delta: number): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return toDateKey(date);
}

function startOfMonth(dateKey: string): string {
  const date = new Date(`${dateKey.slice(0, 10)}T00:00:00.000Z`);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

function monthLabel(dateKey: string): string {
  const date = new Date(`${dateKey.slice(0, 10)}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(date);
}

function monthCells(monthKey: string): Array<{ key: string | null; label: string }> {
  const monthStart = new Date(`${monthKey}T00:00:00.000Z`);
  const year = monthStart.getUTCFullYear();
  const month = monthStart.getUTCMonth();
  const firstDayIndex = monthStart.getUTCDay();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const cells: Array<{ key: string | null; label: string }> = [];

  for (let i = 0; i < firstDayIndex; i += 1) {
    cells.push({ key: null, label: "" });
  }

  for (let day = 1; day <= lastDay; day += 1) {
    const date = new Date(Date.UTC(year, month, day));
    cells.push({ key: toDateKey(date), label: String(day) });
  }

  return cells;
}

export default function AttendancePage() {
  const { text } = useDashboardLanguage();
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [attendance, setAttendance] = useState<AttendanceState>({});
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [loadedDateKey, setLoadedDateKey] = useState<string>(selectedDate);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  useEffect(() => {
    fetch("/api/workers")
      .then((r) => r.json())
      .then((data) => {
        const list: Worker[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.workers)
            ? data.workers
            : [];
        setWorkers(list);
        const map: Record<string, boolean> = {};
        list.forEach((w: Worker) => (map[w.id] = true));
        setAttendance(map);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadAttendance() {
      setAttendanceLoading(true);
      setMessage(null);

      try {
        const response = await fetch(`/api/attendance?dateKey=${selectedDate}`);
        const payload = (await response.json()) as
          | { success: true; dateKey: string; entries: Array<{ workerId: string; present: boolean }> }
          | { success: false; error: string };

        if (!response.ok || !payload.success) {
          throw new Error(payload.success ? "Unable to load attendance." : payload.error);
        }

        if (cancelled) return;

        const nextAttendance: AttendanceState = {};
        workers.forEach((worker) => {
          nextAttendance[worker.id] = true;
        });

        payload.entries.forEach((entry) => {
          nextAttendance[entry.workerId] = entry.present;
        });

        setAttendance(nextAttendance);
        setLoadedDateKey(payload.dateKey);
      } catch (error) {
        if (!cancelled) {
          setMessage(error instanceof Error ? error.message : "Unable to load attendance.");
        }
      } finally {
        if (!cancelled) {
          setAttendanceLoading(false);
        }
      }
    }

    if (workers.length > 0) {
      void loadAttendance();
    }

    return () => {
      cancelled = true;
    };
  }, [selectedDate, workers]);

  const filteredWorkers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return workers;
    }

    return workers.filter((worker) => worker.name.toLowerCase().includes(term));
  }, [search, workers]);

  const presentCount = useMemo(
    () => workers.filter((worker) => attendance[worker.id] ?? true).length,
    [attendance, workers]
  );

  const calendarMonth = startOfMonth(selectedDate);
  const cells = useMemo(() => monthCells(calendarMonth), [calendarMonth]);
  const currentMonthKey = startOfMonth(todayKey);
  const canGoNextMonth = calendarMonth < currentMonthKey;

  function shiftMonth(delta: number) {
    const current = new Date(`${calendarMonth}T00:00:00.000Z`);
    current.setUTCMonth(current.getUTCMonth() + delta, 1);
    const nextMonthKey = toDateKey(current);

    if (nextMonthKey > todayKey) {
      return;
    }

    setSelectedDate(nextMonthKey);
  }

  async function loadPreviousDay() {
    const previousDate = addDays(selectedDate, -1);
    const response = await fetch(`/api/attendance?dateKey=${previousDate}`);
    const payload = (await response.json()) as
      | { success: true; dateKey: string; entries: Array<{ workerId: string; present: boolean }> }
      | { success: false; error: string };

    if (response.ok && payload.success) {
      const nextAttendance: AttendanceState = {};
      workers.forEach((worker) => {
        nextAttendance[worker.id] = true;
      });

      payload.entries.forEach((entry) => {
        nextAttendance[entry.workerId] = entry.present;
      });

      setAttendance(nextAttendance);
      setMessage(`Copied ${previousDate}.`);
    }
  }

  async function save() {
    setSaving(true);
    setMessage(null);

    try {
      const entries = workers.map((worker) => ({ workerId: worker.id, present: attendance[worker.id] ?? true }));
      const response = await fetch("/api/attendance/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dateKey: selectedDate, entries }),
      });

      const payload = (await response.json()) as
        | { success: true; message: string }
        | { success: false; error: string };

      if (!response.ok || !payload.success) {
        throw new Error(payload.success ? "Unable to save attendance." : payload.error);
      }

      setLoadedDateKey(selectedDate);
      setMessage(payload.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save attendance.");
    } finally {
      setSaving(false);
    }
  }

  const selectedLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${selectedDate}T00:00:00.000Z`));

  return (
    <section className="space-y-5">
      <div className="rounded-[1.75rem] app-surface p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.35em] app-muted">{text.attendanceHeading}</p>
            <h1 className="text-3xl font-black tracking-tight app-card-title">{text.attendanceCalendarHeading}</h1>
            {/* helper moved below save button */}
          </div>
          <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 lg:min-w-[520px]">
            <div className="rounded-2xl app-surface-soft px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.25em] app-muted">{text.dashboardToday}</p>
              <p className="mt-1 text-sm font-bold app-card-title">{selectedLabel}</p>
            </div>
            <div className="rounded-2xl app-surface-soft px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.25em] app-muted">{text.attendanceCalendarHeading}</p>
              <p className="mt-1 text-sm font-bold app-card-title">{monthLabel(calendarMonth)}</p>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-[1.75rem] app-surface p-6">
          <div className="space-y-4">
            {[1,2,3].map((n) => (
              <div key={n} className="rounded-2xl app-surface-soft px-4 py-4">
                <div className="skeleton skeleton-text" />
                <div className="skeleton skeleton-rect mt-2" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[1.75rem] app-surface p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] app-muted">{text.attendanceCalendarMonth}</p>
                <h2 className="mt-1 text-2xl font-black app-card-title">{monthLabel(calendarMonth)}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => shiftMonth(-1)} className="rounded-full app-button-secondary px-4 py-2 text-sm font-semibold">{text.attendanceCalendarPrevious}</button>
                <button type="button" onClick={() => setSelectedDate(toDateKey(new Date()))} className="rounded-full app-button-secondary px-4 py-2 text-sm font-semibold">{text.attendanceCalendarToday}</button>
                <button type="button" onClick={() => shiftMonth(1)} disabled={!canGoNextMonth} className="rounded-full app-button-secondary px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40">{text.attendanceCalendarNext}</button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase tracking-[0.25em] app-muted">
              {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day) => (
                <div key={day} className="py-2">{day}</div>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-7 gap-2">
              {cells.map((cell, index) => {
                if (!cell.key) {
                  return <div key={`blank-${index}`} className="aspect-square rounded-2xl app-surface-soft" />;
                }

                const isSelected = cell.key === selectedDate;

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => {
                      if (cell.key && cell.key <= todayKey) {
                        setSelectedDate(cell.key);
                      }
                    }}
                    className={[
                      "aspect-square rounded-2xl border p-2 text-left transition",
                      cell.key > todayKey ? "cursor-not-allowed opacity-40" : "",
                      isSelected
                        ? "border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent)_18%,var(--panel))] text-foreground shadow-lg"
                        : "app-surface text-foreground hover:border-[color-mix(in_srgb,var(--foreground)_16%,transparent)] hover:bg-[color-mix(in_srgb,var(--panel)_94%,transparent)]",
                    ].join(" ")}
                    disabled={cell.key > todayKey}
                  >
                    <div className="flex h-full flex-col justify-between">
                      <span className="text-lg font-black leading-none">{cell.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 rounded-[1.75rem] app-surface p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] app-muted">{text.attendanceCalendarHeading}</p>
                <h2 className="mt-1 text-2xl font-black app-card-title">{selectedLabel}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setAttendance(Object.fromEntries(workers.map((worker) => [worker.id, true])))} className="rounded-full app-button-secondary px-4 py-2 text-sm font-semibold">{text.attendanceCalendarMarkAllPresent}</button>
                <button type="button" onClick={() => setAttendance(Object.fromEntries(workers.map((worker) => [worker.id, false])))} className="rounded-full app-button-secondary px-4 py-2 text-sm font-semibold">{text.attendanceCalendarMarkAllAbsent}</button>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={text.attendanceCalendarSearch}
                  className="h-12 w-full rounded-2xl app-input px-4 text-sm outline-none transition focus:border-[color-mix(in_srgb,var(--accent)_60%,transparent)]"
              />
              <button type="button" onClick={() => void loadPreviousDay()} className="h-12 rounded-2xl app-button-secondary px-4 text-sm font-semibold">
                {text.attendanceCalendarCopyPrevious}
              </button>
            </div>

            {attendanceLoading ? (
              <div className="rounded-2xl app-surface-soft px-4 py-3 text-sm app-muted">{text.loadingWorkers}</div>
            ) : null}

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {filteredWorkers.map((worker) => {
                const isPresent = attendance[worker.id] ?? true;

                return (
                  <div key={worker.id} className="rounded-2xl app-surface-soft p-4">
                    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-lg font-bold app-card-title">{worker.name}</h3>
                        <p className="text-xs uppercase tracking-[0.25em] app-muted">{text.dailyWage}</p>
                      </div>
                      {typeof worker.dailyWageRate === "number" ? (
                        <p className="text-sm font-bold app-card-title">₹{worker.dailyWageRate.toLocaleString("en-IN")}</p>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAttendance((current) => ({ ...current, [worker.id]: true }))}
                        className={`min-h-[52px] rounded-2xl px-4 text-sm font-bold transition ${isPresent ? "app-button-primary" : "app-button-secondary"}`}
                      >
                          {text.present}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttendance((current) => ({ ...current, [worker.id]: false }))}
                        className={`min-h-[52px] rounded-2xl px-4 text-sm font-bold transition ${!isPresent ? "app-button-primary" : "app-button-secondary"}`}
                      >
                          {text.absent}
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredWorkers.length === 0 ? (
                <div className="rounded-2xl app-surface px-4 py-6 text-sm app-muted">
                  No workers match the current filter.
                </div>
              ) : null}
            </div>

            {message ? (
              <div className="rounded-2xl app-surface px-4 py-3 text-sm font-medium app-card-title">
                {message}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => void save()}
              disabled={saving}
              className="min-h-[56px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 rounded-2xl app-button-primary text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : text.attendanceCalendarSave}
            </button>
            <div className="mt-3 text-sm app-muted">
              <p className="text-xs font-semibold">Today • {todayKey}</p>
              <p className="mt-1">{text.dashboardAttendanceHelp}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
