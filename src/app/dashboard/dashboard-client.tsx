"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import SignatureCanvas from "react-signature-canvas";
import {
  BadgeIndianRupee,
  CalendarDays,
  CreditCard,
  LayoutGrid,
  Loader2,
  Package,
  Plus,
  ReceiptText,
  RotateCcw,
  Settings2,
  Wallet,
  X,
  Moon,
  SunMedium,
  Globe,
} from "lucide-react";

import { useAppTheme } from "../theme";

type LanguageCode = "en" | "hi" | "kn";

type DashboardCopy = {
  manageWorkers: string;
  dailyAttendance: string;
  addNewWorker: string;
  name: string;
  dailyWageRate: string;
  openingBalance: string;
  createWorker: string;
  close: string;
  workerRoster: string;
  presentDays: string;
  totalDue: string;
  markAsPaid: string;
  viewHistoryLedger: string;
  settleWorker: string;
  attendanceList: string;
  saveTodayAttendance: string;
  present: string;
  absent: string;
  loading: string;
  totalPaid: string;
  cashFlow: string;
  todayLabel: string;
  workerSignature: string;
  clearCanvas: string;
  quickCash: string;
  signInRequired: string;
  monthSummary: string;
  historyLedger: string;
  loadingWorkers: string;
  noWorkers: string;
  enterName: string;
  enterDailyWageRate: string;
  enterOpeningBalance: string;
  createWorkerHelp: string;
};

type DashboardWorker = {
  id: string;
  name: string;
  dailyWageRate: number;
  openingBalance: number;
  active: boolean;
  presentDays: number;
  totalPaid: number;
  totalDue: number;
  todayPresent: boolean;
};

type DashboardPageData = {
  currentDateKey: string;
  workers: DashboardWorker[];
};

type DashboardClientProps = {
  copy: Record<LanguageCode, DashboardCopy>;
  initialLanguage: LanguageCode;
  initialData: DashboardPageData;
};

type WorkerFormState = {
  name: string;
  dailyWageRate: string;
  openingBalance: string;
};

type SettleFormState = {
  amount: string;
  signature: string;
};

const languageLabels: Record<LanguageCode, string> = {
  en: "EN",
  hi: "HI",
  kn: "KN",
};

const attendanceQuickStyles = {
  present: "border-emerald-400/30 bg-emerald-500/20 text-emerald-50",
  absent: "border-rose-400/30 bg-rose-500/20 text-rose-50",
} as const;

const settleQuickCash = [100, 200, 500, 1000] as const;

const dashboardTabs = [
  { id: "workers", label: "Workers", icon: LayoutGrid },
  { id: "attendance", label: "Attendance", icon: CalendarDays },
  { id: "stock", label: "Stock", icon: Package },
  { id: "udhaari", label: "Udhaari", icon: CreditCard },
] as const;

const panelCard = "rounded-[1.5rem] border border-white/10 bg-white/5 shadow-[0_18px_50px_rgba(2,6,23,0.18)] backdrop-blur-xl";
const panelInner = "rounded-[1.35rem] border border-white/10 bg-black/15";
const solidAction = "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition active:scale-[0.98]";

function money(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function createAttendanceMap(workers: DashboardWorker[]): Record<string, boolean> {
  return Object.fromEntries(workers.map((worker) => [worker.id, worker.todayPresent]));
}

function isDataUrl(value: string): boolean {
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function getWorkerTotalDue(worker: DashboardWorker): number {
  return safeNumber(worker.totalDue, safeNumber(worker.openingBalance));
}

export default function DashboardClient({
  copy,
  initialLanguage,
  initialData,
}: DashboardClientProps) {
  const [language, setLanguage] = useState<LanguageCode>(initialLanguage);
  const [activeTab, setActiveTab] = useState<"workers" | "attendance" | "stock" | "udhaari">(
    "workers"
  );
  const [workers, setWorkers] = useState<DashboardWorker[]>(initialData.workers);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, boolean>>(
    createAttendanceMap(initialData.workers)
  );
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSettleOpen, setIsSettleOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [workerForm, setWorkerForm] = useState<WorkerFormState>({
    name: "",
    dailyWageRate: "",
    openingBalance: "0",
  });
  const [settleForm, setSettleForm] = useState<SettleFormState>({
    amount: "",
    signature: "",
  });
  const [settleWorkerId, setSettleWorkerId] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [settleError, setSettleError] = useState<string | null>(null);
  const [attendanceMessage, setAttendanceMessage] = useState<string | null>(null);
  const [isCreateSubmitting, setIsCreateSubmitting] = useState(false);
  const [isSettleSubmitting, setIsSettleSubmitting] = useState(false);
  const [isAttendanceSubmitting, setIsAttendanceSubmitting] = useState(false);

  const signatureRef = useRef<SignatureCanvas | null>(null);
  const savedAttendanceRef = useRef<Record<string, boolean>>(
    createAttendanceMap(initialData.workers)
  );
  const currentCopy = copy[language];
  const { theme, toggleTheme } = useAppTheme();

  const selectedWorker = useMemo(
    () => workers.find((worker) => worker.id === selectedWorkerId) ?? null,
    [selectedWorkerId, workers]
  );

  const settleWorker = useMemo(
    () => workers.find((worker) => worker.id === settleWorkerId) ?? null,
    [settleWorkerId, workers]
  );

  function openWorkerLedger(workerId: string) {
    setSelectedWorkerId(workerId);
    setIsHistoryOpen(true);
  }

  function openSettleWorker(workerId: string) {
    const worker = workers.find((item) => item.id === workerId) ?? null;

    setSettleWorkerId(workerId);
    setSettleForm({
      amount: String(Math.max(getWorkerTotalDue(worker ?? { totalDue: 0, openingBalance: 0 } as DashboardWorker), 0)),
      signature: "",
    });
    signatureRef.current?.clear();
    setIsSettleOpen(true);
  }

  function handleQuickCash(value: number) {
    setSettleForm((current) => ({
      ...current,
      amount: String(value),
    }));
  }

  function handleCaptureSignature() {
    const canvas = signatureRef.current;

    if (!canvas || canvas.isEmpty()) {
      return;
    }

    const signature = canvas.toDataURL("image/png");
    setSettleForm((current) => ({
      ...current,
      signature,
    }));
  }

  function handleClearCanvas() {
    signatureRef.current?.clear();
    setSettleForm((current) => ({
      ...current,
      signature: "",
    }));
  }

  async function handleCreateWorker(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);
    setIsCreateSubmitting(true);

    try {
      const response = await fetch("/api/workers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          name: workerForm.name,
          dailyWageRate: Number(workerForm.dailyWageRate),
          openingBalance: Number(workerForm.openingBalance),
        }),
      });

      const payload = (await response.json()) as
        | {
            success: true;
            worker: {
              id: string;
              name: string;
              dailyWageRate: number;
              openingBalance: number;
              active: boolean;
            };
          }
        | { success: false; error: string };

      if (!response.ok || !payload.success) {
        throw new Error(payload.success ? "Unable to create worker." : payload.error);
      }

      setWorkers((currentWorkers) =>
        [...currentWorkers,
          {
            id: payload.worker.id,
            name: payload.worker.name,
            dailyWageRate: payload.worker.dailyWageRate,
            openingBalance: payload.worker.openingBalance,
            active: payload.worker.active,
            presentDays: 0,
            totalPaid: 0,
            totalDue: payload.worker.openingBalance,
            todayPresent: true,
          },
        ].sort((left, right) => left.name.localeCompare(right.name))
      );
      setAttendanceMap((currentAttendance) => ({
        ...currentAttendance,
        [payload.worker.id]: true,
      }));
      savedAttendanceRef.current = {
        ...savedAttendanceRef.current,
        [payload.worker.id]: true,
      };
      setWorkerForm({ name: "", dailyWageRate: "", openingBalance: "0" });
      setIsCreateOpen(false);
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Unable to create worker."
      );
    } finally {
      setIsCreateSubmitting(false);
    }
  }

  async function handleSaveAttendance() {
    if (workers.length === 0) {
      setAttendanceMessage(currentCopy.noWorkers);
      return;
    }

    setAttendanceMessage(null);
    setIsAttendanceSubmitting(true);

    try {
      const response = await fetch("/api/attendance/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          dateKey: initialData.currentDateKey,
          entries: workers.map((worker) => ({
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

      setWorkers((currentWorkers) =>
        currentWorkers.map((worker) => {
          const previousPresent = savedAttendanceRef.current[worker.id] ?? true;
          const nextPresent = attendanceMap[worker.id] ?? true;

          if (previousPresent === nextPresent) {
            return {
              ...worker,
              todayPresent: nextPresent,
            };
          }

          const delta = nextPresent ? 1 : -1;
          const nextTotalDue = Math.max(
            0,
            getWorkerTotalDue(worker) + delta * safeNumber(worker.dailyWageRate)
          );

          return {
            ...worker,
            presentDays: worker.presentDays + delta,
            totalDue: nextTotalDue,
            todayPresent: nextPresent,
          };
        })
      );

      savedAttendanceRef.current = { ...attendanceMap };
      setAttendanceMessage(payload.message);
    } catch (error) {
      setAttendanceMessage(
        error instanceof Error ? error.message : "Unable to save attendance."
      );
    } finally {
      setIsAttendanceSubmitting(false);
    }
  }

  async function handleSettleWorker(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSettleError(null);
    setIsSettleSubmitting(true);

    try {
      if (!settleWorker) {
        throw new Error(currentCopy.noWorkers);
      }

      const amount = Number(settleForm.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Enter a valid settlement amount.");
      }

      const signature =
        settleForm.signature ||
        (signatureRef.current && !signatureRef.current.isEmpty()
          ? signatureRef.current.toDataURL("image/png")
          : "");

      if (!isDataUrl(signature)) {
        throw new Error("Draw a signature before settling the worker.");
      }

      const response = await fetch("/api/payout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          workerId: settleWorker.id,
          type: "Wage",
          amount,
          signatureImg: signature,
        }),
      });

      const payload = (await response.json()) as
        | { success: true }
        | { success: false; error: string };

      if (!response.ok || !payload.success) {
        throw new Error(payload.success ? "Unable to settle worker." : payload.error);
      }

      setWorkers((currentWorkers) =>
        currentWorkers.map((worker) =>
          worker.id === settleWorker.id
            ? {
                ...worker,
                totalPaid: worker.totalPaid + amount,
                totalDue: Math.max(0, getWorkerTotalDue(worker) - amount),
              }
            : worker
        )
      );
      setIsSettleOpen(false);
      setSettleWorkerId(null);
    } catch (error) {
      setSettleError(
        error instanceof Error ? error.message : "Unable to settle worker."
      );
    } finally {
      setIsSettleSubmitting(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 py-4 pb-28 sm:px-6 lg:px-8">
      <nav className="mb-4 flex items-center justify-between gap-3 rounded-[1rem] border border-white/10 bg-white/5 px-4 py-3 z-50">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent/90">BusinessFlow</p>
            <p className="text-xs text-white/60">{currentCopy.monthSummary}</p>
          </div>

          <div className="hidden gap-2 sm:flex">
            <button
              onClick={() => setActiveTab("workers")}
              className={`rounded-md px-3 py-2 text-sm font-semibold ${activeTab === "workers" ? "bg-accent text-slate-950" : "text-white/80 hover:text-white"}`}
              type="button"
            >
              Workers
            </button>
            <button
              onClick={() => setActiveTab("stock")}
              className={`rounded-md px-3 py-2 text-sm font-semibold ${activeTab === "stock" ? "bg-accent text-slate-950" : "text-white/80 hover:text-white"}`}
              type="button"
            >
              Stock
            </button>
            <button
              onClick={() => setActiveTab("udhaari")}
              className={`rounded-md px-3 py-2 text-sm font-semibold ${activeTab === "udhaari" ? "bg-accent text-slate-950" : "text-white/80 hover:text-white"}`}
              type="button"
            >
              Udhaari
            </button>
          </div>

          
        </div>

        <div className="flex items-center gap-3">
            {/* Mobile controls (right side) - ensure visible on small screens */}
            <div className="sm:hidden flex items-center gap-2">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById("mobile-lang-menu");
                    if (el) el.classList.toggle("hidden");
                  }}
                  className="rounded-full app-button-primary p-2 bg-black/40 text-white shadow-md ring-2 ring-offset-2 ring-accent/60"
                  aria-label="Language"
                >
                  <Globe className="h-5 w-5 text-white" />
                </button>
                <div id="mobile-lang-menu" className="hidden absolute right-0 mt-12 w-28 rounded-md app-surface shadow-lg z-50">
                  {(Object.keys(copy) as LanguageCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setLanguage(code);
                        const el = document.getElementById("mobile-lang-menu");
                        if (el) el.classList.add("hidden");
                      }}
                      className={`block w-full text-left px-3 py-2 text-sm ${language === code ? "bg-accent text-slate-950" : "app-muted"}`}
                    >
                      {languageLabels[code]}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleTheme()}
                className="rounded-full app-button-primary p-2 bg-black/40 text-white shadow-md ring-2 ring-offset-2 ring-accent/60"
                aria-label="Toggle theme"
              >
                {theme === "dark" ? <SunMedium className="h-5 w-5 text-white" /> : <Moon className="h-5 w-5 text-white" />}
              </button>
            </div>
          {/* Desktop language pills hidden on very small screens */}
          <div className="hidden sm:flex items-center gap-1 rounded-full border border-white/10 bg-black/20 p-1">
            {(Object.keys(copy) as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  language === code ? "bg-accent text-slate-950" : "text-white/70 hover:text-white"
                }`}
              >
                {languageLabels[code]}
              </button>
            ))}
          </div>

          

          <div className="flex items-center gap-2">
            <a href="/login" className="rounded-md px-3 py-2 text-sm font-semibold text-foreground">Login</a>
            <a href="/signup" className="rounded-md app-button-primary px-3 py-2 text-sm font-semibold text-white">Sign Up</a>
          </div>
        </div>
      </nav>

      {activeTab === "workers" ? (
        <section className="space-y-4">
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[1.5rem] bg-white px-5 py-4 text-lg font-black text-slate-950 transition hover:-translate-y-0.5"
          >
            <Plus className="h-5 w-5" />
            {currentCopy.addNewWorker}
          </button>

          <div className="grid gap-4">
            {workers.map((worker) => (
              <article
                key={worker.id}
                className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5 shadow-xl shadow-black/15"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/45">
                      {currentCopy.workerRoster}
                    </p>
                    <h2 className="mt-2 text-2xl font-black tracking-tight text-white">
                      {worker.name}
                    </h2>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2 text-right">
                    <p className="text-[10px] uppercase tracking-[0.28em] text-white/45">
                      {currentCopy.presentDays}
                    </p>
                    <p className="text-2xl font-black text-white">{worker.presentDays}</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
                      {currentCopy.dailyWageRate}
                    </p>
                    <p className="mt-1 text-lg font-bold text-white">
                      {money(worker.dailyWageRate)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
                      {currentCopy.totalPaid}
                    </p>
                    <p className="mt-1 text-lg font-bold text-white">{money(worker.totalPaid)}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
                      {currentCopy.openingBalance}
                    </p>
                    <p className="mt-1 text-lg font-bold text-white">
                      {money(worker.openingBalance)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-[1.5rem] border border-accent/20 bg-accent/10 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-accent/80">
                    {currentCopy.totalDue}
                  </p>
                  <p className="mt-1 text-3xl font-black text-white">{money(getWorkerTotalDue(worker))}</p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => openSettleWorker(worker.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-[1.5rem] bg-white px-4 py-4 text-sm font-black text-slate-950 transition hover:-translate-y-0.5"
                  >
                    <Wallet className="h-4 w-4" />
                    {currentCopy.markAsPaid}
                  </button>
                  <button
                    type="button"
                    onClick={() => openWorkerLedger(worker.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-[1.5rem] border border-white/10 bg-white/5 px-4 py-4 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    <ReceiptText className="h-4 w-4" />
                    {currentCopy.viewHistoryLedger}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm("Mark this worker as cleared?")) {
                        return;
                      }

                      const response = await fetch(`/api/workers/${worker.id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ totalDue: 0 }),
                      });
  
                      const payload = (await response.json()) as
                        | { success: true; worker?: Partial<DashboardWorker> }
                        | { success: false; error: string };

                      if (response.ok && "success" in payload && payload.success) {
                        setWorkers((currentWorkers) =>
                          currentWorkers.map((item) =>
                            item.id === worker.id ? { ...item, totalDue: 0 } : item
                          )
                        );
                      }
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-[1.5rem] border border-amber-300 bg-amber-400/15 px-4 py-4 text-sm font-black text-amber-50 transition hover:bg-amber-400/25"
                  >
                    Cleared
                  </button>
                </div>
              </article>
            ))}
          </div>

          {workers.length === 0 ? (
            <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 text-white/70 shadow-xl shadow-black/15">
              {currentCopy.noWorkers}
            </div>
          ) : null}
        </section>
      ) : activeTab === "attendance" ? (
        <section className="space-y-4">
          <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5 shadow-xl shadow-black/15">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/45">
                  {currentCopy.todayLabel} • {initialData.currentDateKey}
                </p>
                <h2 className="mt-2 text-2xl font-black text-white">
                  {currentCopy.attendanceList}
                </h2>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2 text-right">
                <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
                  {currentCopy.loadingWorkers}
                </p>
                <p className="text-lg font-black text-white">{workers.length}</p>
              </div>
            </div>

            <div className="space-y-3">
              {workers.map((worker) => {
                const isPresent = attendanceMap[worker.id] ?? true;

                return (
                  <div
                    key={worker.id}
                    className="rounded-[1.5rem] border border-white/10 bg-black/20 p-4"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/45">
                          {currentCopy.dailyAttendance}
                        </p>
                        <h3 className="mt-1 text-xl font-black text-white">{worker.name}</h3>
                      </div>
                      <p className="text-sm font-bold text-white/70">{money(worker.dailyWageRate)}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setAttendanceMap((current) => ({
                            ...current,
                            [worker.id]: true,
                          }))
                        }
                        className={`rounded-[1.4rem] border px-4 py-4 text-lg font-black transition ${
                          isPresent
                            ? attendanceQuickStyles.present
                            : "border-white/10 bg-white/5 text-white/70"
                        }`}
                      >
                        ✔️ {currentCopy.present}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAttendanceMap((current) => ({
                            ...current,
                            [worker.id]: false,
                          }))
                        }
                        className={`rounded-[1.4rem] border px-4 py-4 text-lg font-black transition ${
                          !isPresent
                            ? attendanceQuickStyles.absent
                            : "border-white/10 bg-white/5 text-white/70"
                        }`}
                      >
                        ❌ {currentCopy.absent}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {workers.length === 0 ? (
              <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5 text-sm text-white/70">
                {currentCopy.noWorkers}
              </div>
            ) : null}
          </div>

          {attendanceMessage ? (
            <div className="rounded-[1.5rem] border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-100">
              {attendanceMessage}
            </div>
          ) : null}

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-slate-950/90 px-4 py-4 backdrop-blur-xl sm:px-6">
            <button
              type="button"
              onClick={handleSaveAttendance}
              disabled={isAttendanceSubmitting || workers.length === 0}
              className="w-full rounded-2xl bg-green-600 py-5 text-2xl font-bold text-white shadow-[0_18px_45px_rgba(22,163,74,0.35)] transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-80"
            >
              {isAttendanceSubmitting ? (
                <span className="inline-flex items-center gap-3">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  {currentCopy.loading}
                </span>
              ) : (
                `💾 ${currentCopy.saveTodayAttendance}`
              )}
            </button>
          </div>
        </section>
      ) : activeTab === "stock" ? (
        <section className="space-y-4">
          <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 text-white/70 shadow-xl shadow-black/15">
            <h2 className="text-2xl font-black">Stock Management</h2>
            <p className="mt-2 text-sm">Mobile-friendly stock list, add/remove items, and quick counts (coming).</p>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 text-white/70 shadow-xl shadow-black/15">
            <h2 className="text-2xl font-black">Udhaari / Credit</h2>
            <p className="mt-2 text-sm">Udhaari ledger, outstanding balances and quick collection tools (coming).</p>
          </div>
        </section>
      )}

      {isCreateOpen ? (
        <div className="fixed inset-0 z-40 flex items-end bg-slate-950/70 p-4 backdrop-blur-sm sm:items-center">
          <form
            onSubmit={handleCreateWorker}
            className="w-full rounded-[2rem] border border-white/10 bg-slate-950 p-5 shadow-2xl shadow-black/40"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/45">
                  {currentCopy.addNewWorker}
                </p>
                <h3 className="mt-1 text-2xl font-black text-white">{currentCopy.createWorker}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="rounded-full border border-white/10 bg-white/5 p-2 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-2">
                <span className="text-sm font-semibold text-white/80">{currentCopy.name}</span>
                <input
                  value={workerForm.name}
                  onChange={(event) => setWorkerForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder={currentCopy.enterName}
                  className="h-14 w-full rounded-[1.3rem] border border-white/10 bg-white/5 px-4 text-white outline-none placeholder:text-white/30"
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm font-semibold text-white/80">{currentCopy.dailyWageRate}</span>
                <input
                  value={workerForm.dailyWageRate}
                  onChange={(event) => setWorkerForm((current) => ({ ...current, dailyWageRate: event.target.value }))}
                  placeholder={currentCopy.enterDailyWageRate}
                  type="text"
                  inputMode="numeric"
                  className="h-14 w-full rounded-[1.3rem] border border-white/10 bg-white/5 px-4 text-white outline-none placeholder:text-white/30"
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm font-semibold text-white/80">{currentCopy.openingBalance}</span>
                <input
                  value={workerForm.openingBalance}
                  onChange={(event) => setWorkerForm((current) => ({ ...current, openingBalance: event.target.value }))}
                  placeholder={currentCopy.enterOpeningBalance}
                  type="text"
                  inputMode="numeric"
                  className="h-14 w-full rounded-[1.3rem] border border-white/10 bg-white/5 px-4 text-white outline-none placeholder:text-white/30"
                />
              </label>
            </div>

            {createError ? (
              <div className="mt-3 rounded-2xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                {createError}
              </div>
            ) : (
              <p className="mt-3 text-sm text-white/50">{currentCopy.createWorkerHelp}</p>
            )}

            <button
              type="submit"
              disabled={isCreateSubmitting}
              className="mt-4 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 text-base font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isCreateSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
              {currentCopy.createWorker}
            </button>
          </form>
        </div>
      ) : null}

      {isSettleOpen && settleWorker ? (
        <div className="fixed inset-0 z-40 flex items-end bg-slate-950/70 p-4 backdrop-blur-sm sm:items-center">
          <form
            onSubmit={handleSettleWorker}
            className="w-full rounded-[2rem] border border-white/10 bg-slate-950 p-5 shadow-2xl shadow-black/40"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/45">
                  {currentCopy.settleWorker}
                </p>
                <h3 className="mt-1 text-2xl font-black text-white">{settleWorker.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSettleOpen(false)}
                className="rounded-full border border-white/10 bg-white/5 p-2 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-white/80">
                  <BadgeIndianRupee className="h-4 w-4 text-accent" />
                  {currentCopy.totalDue}
                </span>
                <input
                  value={settleForm.amount}
                  onChange={(event) => setSettleForm((current) => ({ ...current, amount: event.target.value }))}
                  type="text"
                  inputMode="numeric"
                  className="h-14 w-full rounded-[1.3rem] border border-white/10 bg-white/5 px-4 text-2xl font-black text-white outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                {settleQuickCash.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleQuickCash(value)}
                    className="rounded-[1.2rem] border border-white/10 bg-white/5 py-3 text-lg font-black text-white"
                  >
                    +₹{value}
                  </button>
                ))}
              </div>

              <div className="rounded-[1.5rem] border-2 border-white/80 bg-black p-2">
                <div className="rounded-[1.2rem] bg-white">
                  <SignatureCanvas
                    ref={signatureRef}
                    penColor="#08111d"
                    clearOnResize
                    onEnd={handleCaptureSignature}
                    canvasProps={{ className: "h-48 w-full touch-none bg-white" }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleClearCanvas}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-white"
              >
                <RotateCcw className="h-4 w-4" />
                {currentCopy.clearCanvas}
              </button>
            </div>

            {settleError ? (
              <div className="mt-3 rounded-2xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                {settleError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSettleSubmitting}
              className="mt-4 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-green-600 text-xl font-black text-white disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSettleSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {currentCopy.markAsPaid}
            </button>
          </form>
        </div>
      ) : null}

      {isHistoryOpen && selectedWorker ? (
        <div className="fixed inset-0 z-40 flex items-end bg-slate-950/70 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full rounded-[2rem] border border-white/10 bg-slate-950 p-5 shadow-2xl shadow-black/40">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/45">
                  {currentCopy.historyLedger}
                </p>
                <h3 className="mt-1 text-2xl font-black text-white">{selectedWorker.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsHistoryOpen(false)}
                className="rounded-full border border-white/10 bg-white/5 p-2 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
                  {currentCopy.openingBalance}
                </p>
                <p className="mt-1 text-xl font-black text-white">{money(selectedWorker.openingBalance)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
                  {currentCopy.presentDays}
                </p>
                <p className="mt-1 text-xl font-black text-white">{selectedWorker.presentDays}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
                  {currentCopy.totalPaid}
                </p>
                <p className="mt-1 text-xl font-black text-white">{money(selectedWorker.totalPaid)}</p>
              </div>
            </div>

            <div className="mt-4 rounded-[1.5rem] border border-accent/20 bg-accent/10 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-accent/80">
                {currentCopy.totalDue}
              </p>
              <p className="mt-1 text-3xl font-black text-white">{money(selectedWorker.totalDue)}</p>
            </div>

            <button
              type="button"
              onClick={() => setIsHistoryOpen(false)}
              className="mt-4 inline-flex h-14 w-full items-center justify-center rounded-2xl bg-white px-5 text-base font-black text-slate-950"
            >
              {currentCopy.close}
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}