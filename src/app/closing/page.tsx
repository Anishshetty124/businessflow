"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import SignatureCanvas from "react-signature-canvas";
import {
  ArrowLeft,
  BadgeIndianRupee,
  Loader2,
  RotateCcw,
  Signature,
  Sparkles,
  UserRound,
} from "lucide-react";

type LanguageCode = "en" | "hi" | "kn";

type UIStrings = {
  dailyAttendance: string;
  selectWorker: string;
  cashPaid: string;
  workerSignature: string;
  saveEntry: string;
  loading: string;
  quickCash: string;
  clearCanvas: string;
  addFirstStaff: string;
  signIn: string;
  createAccount: string;
  noWorkers: string;
  signingIn: string;
  enterAmount: string;
  actionHint: string;
  workerRequired: string;
  amountRequired: string;
  signatureRequired: string;
  saved: string;
};

const uiText: Record<LanguageCode, UIStrings> = {
  en: {
    dailyAttendance: "Daily Attendance",
    selectWorker: "Select Worker",
    cashPaid: "Cash Paid",
    workerSignature: "Worker Signature",
    saveEntry: "Save Entry",
    loading: "Loading...",
    quickCash: "Quick Cash",
    clearCanvas: "Clear Canvas",
    addFirstStaff: "Add your first staff member to begin.",
    signIn: "Sign in",
    createAccount: "Create account",
    noWorkers: "No workers found.",
    signingIn: "Please sign in to load workers.",
    enterAmount: "Enter amount",
    actionHint: "Tap a shortcut or type a custom amount.",
    workerRequired: "Select a worker first.",
    amountRequired: "Enter a valid cash amount.",
    signatureRequired: "Draw the worker signature before saving.",
    saved: "Entry saved successfully.",
  },
  hi: {
    dailyAttendance: "दैनिक हाजिरी",
    selectWorker: "मजदूर चुनें",
    cashPaid: "नकद भुगतान",
    workerSignature: "मजदूर के दस्तखत",
    saveEntry: "खाता सुरक्षित करें",
    loading: "लोड हो रहा है...",
    quickCash: "त्वरित नकद",
    clearCanvas: "कैनवास साफ़ करें",
    addFirstStaff: "शुरू करने के लिए अपना पहला स्टाफ जोड़ें।",
    signIn: "साइन इन",
    createAccount: "खाता बनाएं",
    noWorkers: "कोई मजदूर नहीं मिला।",
    signingIn: "मजदूर सूची देखने के लिए साइन इन करें।",
    enterAmount: "राशि दर्ज करें",
    actionHint: "शॉर्टकट टैप करें या राशि लिखें।",
    workerRequired: "पहले मजदूर चुनें।",
    amountRequired: "सही नकद राशि दर्ज करें।",
    signatureRequired: "सहेजने से पहले मजदूर के दस्तखत बनाएं।",
    saved: "एंट्री सुरक्षित हो गई।",
  },
  kn: {
    dailyAttendance: "ದೈನಂದಿನ ಹಾಜರಾತಿ",
    selectWorker: "ಕೆಲಸಗಾರನನ್ನು ಆಯ್ಕೆ ಮಾಡಿ",
    cashPaid: "ನಗದು ಪಾವತಿ",
    workerSignature: "ಕೆಲಸಗಾರನ ಸಹಿ",
    saveEntry: "ಖಾತೆ ಉಳಿಸಿ",
    loading: "ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
    quickCash: "ತ್ವರಿತ ನಗದು",
    clearCanvas: "ಕ್ಯಾನ್ವಾಸ್ ತೆರವುಗೊಳಿಸಿ",
    addFirstStaff: "ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಮೊದಲ ಸಿಬ್ಬಂದಿಯನ್ನು ಸೇರಿಸಿ.",
    signIn: "ಸೈನ್ ಇನ್",
    createAccount: "ಖಾತೆ ರಚಿಸಿ",
    noWorkers: "ಯಾವುದೇ ಕೆಲಸಗಾರರು ಸಿಗಲಿಲ್ಲ.",
    signingIn: "ಕೆಲಸಗಾರರ ಪಟ್ಟಿಯನ್ನು ನೋಡಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.",
    enterAmount: "ಮೊತ್ತ ನಮೂದಿಸಿ",
    actionHint: "ಶಾರ್ಟ್‌ಕಟ್ ಒತ್ತಿ ಅಥವಾ ಮೊತ್ತವನ್ನು ಟೈಪ್ ಮಾಡಿ.",
    workerRequired: "ಮೊದಲು ಕೆಲಸಗಾರನನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.",
    amountRequired: "ಮಾನ್ಯ ನಗದು ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ.",
    signatureRequired: "ಉಳಿಸುವ ಮೊದಲು ಕೆಲಸಗಾರನ ಸಹಿಯನ್ನು ಬರೆಯಿರಿ.",
    saved: "ಎಂಟ್ರಿ ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ.",
  },
};

type TransactionType = "Wage" | "Advance";

type WorkerOption = {
  id: string;
  name: string;
  dailyWageRate: number;
};

type WorkerApiRecord = WorkerOption & {
  active: boolean;
};

type PayoutResponse =
  | {
      success: true;
      message: string;
      transaction: {
        id: string;
        merchantId: string;
        workerId: string;
        type: TransactionType;
        amount: number;
        date: string;
      };
    }
  | {
      success: false;
      error: string;
    };

const quickCashValues = [100, 200, 500, 1000] as const;

const moneyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const signatureDataUrlPattern =
  /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

function isValidSignatureDataUrl(value: string) {
  return signatureDataUrlPattern.test(value);
}

function isWorkerApiRecord(value: unknown): value is WorkerApiRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    typeof record.dailyWageRate === "number" &&
    typeof record.active === "boolean"
  );
}

export default function ClosingLedgerPage() {
  const signatureRef = useRef<SignatureCanvas | null>(null);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [isWorkersLoading, setIsWorkersLoading] = useState(true);
  const [workersError, setWorkersError] = useState<string | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [signatureDataUrl, setSignatureDataUrl] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const copy = uiText[language];
  const copyRef = useRef(copy);

  useEffect(() => {
    copyRef.current = copy;
  }, [copy]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadWorkers() {
      setIsWorkersLoading(true);
      setWorkersError(null);

      try {
        const response = await fetch("/api/workers", {
          signal: controller.signal,
          credentials: "same-origin",
        });

        const payload = (await response.json()) as unknown;

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error(copyRef.current.signingIn);
          }

          const message =
            typeof payload === "object" &&
            payload !== null &&
            !Array.isArray(payload) &&
            typeof (payload as Record<string, unknown>).error === "string"
              ? (payload as Record<string, string>).error
              : "Unable to load workers right now.";

          throw new Error(message);
        }

        if (!Array.isArray(payload) || !payload.every(isWorkerApiRecord)) {
          throw new Error("Unexpected workers response from the server.");
        }

        const nextWorkers = payload.map(({ id, name, dailyWageRate }) => ({
          id,
          name,
          dailyWageRate,
        }));

        setWorkers(nextWorkers);

        if (nextWorkers.length > 0) {
          setSelectedWorkerId((currentWorkerId) => {
            const currentWorker = nextWorkers.find(
              (worker) => worker.id === currentWorkerId
            );

            return currentWorker ? currentWorker.id : nextWorkers[0].id;
          });

          setAmount((currentAmount) =>
            currentAmount.trim().length > 0
              ? currentAmount
              : String(nextWorkers[0].dailyWageRate)
          );
        } else {
          setSelectedWorkerId("");
          setAmount("");
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setWorkers([]);
        setSelectedWorkerId("");
        setAmount("");
        setWorkersError(
          error instanceof Error ? error.message : "Unable to load workers."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsWorkersLoading(false);
        }
      }
    }

    void loadWorkers();

    return () => {
      controller.abort();
    };
  }, []);

  const selectedWorker =
    workers.find((worker) => worker.id === selectedWorkerId) ?? null;

  function captureSignature(): string {
    const signaturePad = signatureRef.current;

    if (!signaturePad || signaturePad.isEmpty()) {
      throw new Error(copy.signatureRequired);
    }

    const dataUrl = signaturePad.toDataURL("image/png");
    setSignatureDataUrl(dataUrl);
    return dataUrl;
  }

  function handleClearSignature() {
    signatureRef.current?.clear();
    setSignatureDataUrl("");
    setStatusMessage(null);
    setErrorMessage(null);
  }

  function handleQuickCash(value: number) {
    setAmount(String(value));
    setStatusMessage(null);
    setErrorMessage(null);
  }

  function handleAutoSaveSignature() {
    try {
      captureSignature();
      setErrorMessage(null);
      setStatusMessage(copy.saved);
    } catch {
      setSignatureDataUrl("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      if (!selectedWorker) {
        throw new Error(copy.workerRequired);
      }

      const parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        throw new Error(copy.amountRequired);
      }

      const signatureImg =
        signatureDataUrl ||
        (() => {
          const dataUrl = captureSignature();
          return dataUrl;
        })();

      if (!isValidSignatureDataUrl(signatureImg)) {
        throw new Error("The signature capture is not a valid base64 data URL.");
      }

      const response = await fetch("/api/payout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          workerId: selectedWorker.id,
          type: "Wage",
          amount: parsedAmount,
          signatureImg,
        }),
      });

      const payload = (await response.json()) as PayoutResponse;

      if (!response.ok || !payload.success) {
        throw new Error(
          payload.success ? "Unable to record the payout." : payload.error
        );
      }

      setStatusMessage(
        `₹${parsedAmount} saved for ${selectedWorker.name} at ${new Date(
          payload.transaction.date
        ).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })}.`
      );
      setSignatureDataUrl("");
      signatureRef.current?.clear();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving the payout."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-3 pb-32 pt-3 sm:px-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-xl sm:rounded-3xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-white/80 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          BusinessFlow
        </Link>

        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/20 p-1">
          {(
            [
              ["en", "EN"],
              ["hi", "HI"],
              ["kn", "KN"],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setLanguage(code)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                language === code
                  ? "bg-accent text-slate-950"
                  : "text-white/70 hover:text-white"
              }`}
              aria-pressed={language === code}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <section className="mb-4 rounded-[1.5rem] border border-white/10 bg-[radial-gradient(circle_at_top,rgba(245,183,75,0.18),transparent_42%),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] p-4 shadow-2xl shadow-black/20 sm:rounded-[1.75rem] sm:p-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          {copy.dailyAttendance}
        </div>
        <h1 className="mt-4 text-2xl font-black tracking-tight text-white sm:text-3xl">
          {copy.dailyAttendance}
        </h1>
        <p className="mt-2 text-sm leading-6 text-white/65">
          {copy.actionHint}
        </p>
      </section>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-2">
          <span className="flex items-center gap-2 text-sm font-semibold text-white/80">
            <UserRound className="h-4 w-4 text-accent" />
            {copy.selectWorker}
          </span>
          <select
            value={selectedWorkerId}
            disabled={isWorkersLoading || Boolean(workersError) || workers.length === 0}
            onChange={(event) => {
              const nextWorkerId = event.target.value;
              setSelectedWorkerId(nextWorkerId);

              const nextWorker =
                workers.find((worker) => worker.id === nextWorkerId) ?? null;

              if (nextWorker) {
                setAmount(String(nextWorker.dailyWageRate));
                setErrorMessage(null);
                setStatusMessage(null);
              }
            }}
            className="min-h-[64px] w-full rounded-[1.25rem] border border-white/12 bg-white/8 px-4 text-base font-semibold text-white outline-none transition focus:border-accent/60 focus:bg-white/12 disabled:cursor-not-allowed disabled:opacity-70 sm:rounded-[1.5rem] sm:px-5 sm:text-xl"
          >
            {isWorkersLoading ? (
              <option value="">{copy.loading}</option>
            ) : workersError ? (
              <option value="">{copy.signingIn}</option>
            ) : workers.length === 0 ? (
              <option value="">{copy.noWorkers}</option>
            ) : (
              workers.map((worker) => (
                <option key={worker.id} value={worker.id} className="text-slate-950">
                  {worker.name} · {moneyFormatter.format(worker.dailyWageRate)}
                </option>
              ))
            )}
          </select>
        </label>

        {workersError ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/80 sm:rounded-3xl">
            <p className="font-semibold text-white">{copy.noWorkers}</p>
            <p className="mt-1 leading-6">{workersError}</p>
            <p className="mt-2 leading-6">{copy.addFirstStaff}</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-950"
              >
                {copy.signIn}
              </Link>
              <Link
                href="/signup"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-white"
              >
                {copy.createAccount}
              </Link>
            </div>
          </div>
        ) : null}

        <label className="block space-y-2">
          <span className="flex items-center gap-2 text-sm font-semibold text-white/80">
            <BadgeIndianRupee className="h-4 w-4 text-accent" />
            {copy.cashPaid}
          </span>
          <input
            type="number"
            inputMode="decimal"
            min="1"
            step="1"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder={copy.enterAmount}
            className="min-h-[64px] w-full rounded-[1.25rem] border border-white/12 bg-white/8 px-4 text-xl font-bold text-white outline-none transition placeholder:text-white/30 focus:border-accent/60 focus:bg-white/12 sm:rounded-[1.5rem] sm:px-5 sm:text-2xl"
          />
        </label>

        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <div className="col-span-2 flex items-center justify-between gap-3 px-1 pt-1">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-white/45">
              {copy.quickCash}
            </p>
            <p className="text-xs text-white/45">₹100 · ₹200 · ₹500 · ₹1000</p>
          </div>

          {quickCashValues.map((value, index) => {
            const styles = [
              "border-emerald-400/25 bg-emerald-500/15 text-emerald-50",
              "border-sky-400/25 bg-sky-500/15 text-sky-50",
              "border-amber-400/25 bg-amber-500/15 text-amber-50",
              "border-fuchsia-400/25 bg-fuchsia-500/15 text-fuchsia-50",
            ] as const;

            return (
              <button
                key={value}
                type="button"
                onClick={() => handleQuickCash(value)}
                className={`rounded-[1.25rem] border px-3 py-4 text-base font-extrabold transition active:scale-[0.99] sm:rounded-[1.5rem] sm:px-4 sm:text-lg ${styles[index]}`}
              >
                +₹{value}
              </button>
            );
          })}
        </div>

        <section className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4 shadow-lg shadow-black/15 sm:rounded-[1.75rem]">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-white/80">
                {copy.workerSignature}
              </p>
              <p className="text-xs text-white/55">{copy.actionHint}</p>
            </div>

            <button
              type="button"
              onClick={handleClearSignature}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-white transition hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.clearCanvas}
            </button>
          </div>

          <div className="rounded-[1.25rem] border-2 border-white/80 bg-slate-950 p-2 shadow-[0_0_0_1px_rgba(0,0,0,0.14)] sm:rounded-[1.5rem]">
            <div className="overflow-hidden rounded-[1.2rem] bg-white">
              <SignatureCanvas
                ref={signatureRef}
                penColor="#08111d"
                clearOnResize
                onEnd={handleAutoSaveSignature}
                canvasProps={{
                  className:
                    "h-[180px] w-full touch-none bg-[linear-gradient(180deg,#f8fafc_0%,#eef4f9_100%)] sm:h-[220px]",
                }}
              />
            </div>
          </div>
        </section>

        {errorMessage ? (
          <div className="rounded-[1.5rem] border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-100">
            {errorMessage}
          </div>
        ) : null}

        {statusMessage ? (
          <div className="rounded-[1.5rem] border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-100">
            {statusMessage}
          </div>
        ) : null}

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-slate-950/90 px-3 py-3 backdrop-blur-xl sm:px-6 sm:py-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-2xl bg-green-600 py-4 text-xl font-bold text-white shadow-[0_18px_45px_rgba(22,163,74,0.35)] transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-80 sm:py-5 sm:text-2xl"
          >
            <span className="inline-flex items-center justify-center gap-3">
              {isSubmitting ? <Loader2 className="h-6 w-6 animate-spin" /> : null}
              {isSubmitting ? copy.loading : copy.saveEntry}
            </span>
          </button>
        </div>
      </form>

      <div className="mt-4 flex items-center gap-2 text-xs text-white/45">
        <Signature className="h-3.5 w-3.5" />
        {selectedWorker ? selectedWorker.name : copy.selectWorker}
      </div>
    </main>
  );
}