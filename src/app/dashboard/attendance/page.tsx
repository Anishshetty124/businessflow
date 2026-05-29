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
      <div className="rounded-[1.75rem] border border-slate-200/80 bg-white/90 p-5 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-slate-500">{text.attendanceHeading}</p>
            <h1 className="text-3xl font-black tracking-tight text-slate-950">{text.attendanceCalendarHeading}</h1>
            <p className="text-sm leading-6 text-slate-600">{text.attendanceCalendarHelp}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4 lg:min-w-[520px]">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">{text.present}</p>
              <p className="mt-1 text-2xl font-black text-slate-950">{presentCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">{text.loadingWorkers}</p>
              <p className="mt-1 text-2xl font-black text-slate-950">{workers.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">{text.attendanceCalendarMonth}</p>
              <p className="mt-1 text-sm font-bold text-slate-950">{monthLabel(calendarMonth)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">{text.dashboardToday}</p>
              <p className="mt-1 text-sm font-bold text-slate-950">{selectedLabel}</p>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-[1.75rem] border border-slate-200/80 bg-white/90 p-6 text-sm text-slate-600 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
          {text.loadingWorkers}
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white/90 p-5 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-slate-500">{text.attendanceCalendarMonth}</p>
                <h2 className="mt-1 text-2xl font-black text-slate-950">{monthLabel(calendarMonth)}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => shiftMonth(-1)} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700">{text.attendanceCalendarPrevious}</button>
                <button type="button" onClick={() => setSelectedDate(toDateKey(new Date()))} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700">{text.attendanceCalendarToday}</button>
                <button type="button" onClick={() => shiftMonth(1)} disabled={!canGoNextMonth} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">{text.attendanceCalendarNext}</button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">
              {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day) => (
                <div key={day} className="py-2">{day}</div>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-7 gap-2">
              {cells.map((cell, index) => {
                if (!cell.key) {
                  return <div key={`blank-${index}`} className="aspect-square rounded-2xl bg-slate-50/80" />;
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
                        ? "border-slate-950 bg-slate-950 text-white shadow-lg shadow-slate-950/15"
                        : "border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50",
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

          <div className="space-y-4 rounded-[1.75rem] border border-slate-200/80 bg-white/90 p-5 shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-slate-500">{text.attendanceCalendarHeading}</p>
                <h2 className="mt-1 text-2xl font-black text-slate-950">{selectedLabel}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setAttendance(Object.fromEntries(workers.map((worker) => [worker.id, true])))} className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">{text.attendanceCalendarMarkAllPresent}</button>
                <button type="button" onClick={() => setAttendance(Object.fromEntries(workers.map((worker) => [worker.id, false])))} className="rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700">{text.attendanceCalendarMarkAllAbsent}</button>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={text.attendanceCalendarSearch}
                className="h-12 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm outline-none transition focus:border-slate-950"
              />
              <button type="button" onClick={() => void loadPreviousDay()} className="h-12 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700">
                {text.attendanceCalendarCopyPrevious}
              </button>
            </div>

            {attendanceLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">{text.loadingWorkers}</div>
            ) : null}

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {filteredWorkers.map((worker) => {
                const isPresent = attendance[worker.id] ?? true;

                return (
                  <div key={worker.id} className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
                    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-slate-950">{worker.name}</h3>
                        <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{text.dailyWage}</p>
                      </div>
                      {typeof worker.dailyWageRate === "number" ? (
                        <p className="text-sm font-bold text-slate-700">₹{worker.dailyWageRate.toLocaleString("en-IN")}</p>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAttendance((current) => ({ ...current, [worker.id]: true }))}
                        className={`min-h-[52px] rounded-2xl px-4 text-sm font-bold transition ${isPresent ? "bg-slate-950 text-white shadow-lg shadow-slate-950/10" : "border border-slate-300 bg-white text-slate-700"}`}
                      >
                        {text.present}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttendance((current) => ({ ...current, [worker.id]: false }))}
                        className={`min-h-[52px] rounded-2xl px-4 text-sm font-bold transition ${!isPresent ? "bg-slate-950 text-white shadow-lg shadow-slate-950/10" : "border border-slate-300 bg-white text-slate-700"}`}
                      >
                        {text.absent}
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredWorkers.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
                  No workers match the current filter.
                </div>
              ) : null}
            </div>

            {message ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700">
                {message}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => void save()}
              disabled={saving}
              className="min-h-[56px] w-full rounded-2xl bg-slate-950 text-base font-semibold text-white shadow-lg shadow-slate-950/15 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : text.attendanceCalendarSave}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
