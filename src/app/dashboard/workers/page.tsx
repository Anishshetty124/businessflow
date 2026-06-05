"use client";

import React, { useEffect, useState } from "react";
import { PencilLine, Trash2, X } from "lucide-react";
import { useDashboardLanguage } from "../language";

type Worker = {
  id: string;
  name: string;
  dailyWageRate: number;
  openingBalance: number;
  presentDays: number;
  totalDue: number;
};

type WorkerEditForm = {
  id: string;
  name: string;
  dailyWageRate: string;
  openingBalance: string;
};

export default function WorkersPage() {
  const { text } = useDashboardLanguage();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [dailyWageRate, setDailyWageRate] = useState("");
  const [openingBalance, setOpeningBalance] = useState("");
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [editingWorkerForm, setEditingWorkerForm] = useState<WorkerEditForm | null>(null);

  const canSubmit = name.trim().length > 0;

  function parseAmount(value: string): number {
    const normalized = value.trim();
    return normalized.length === 0 ? 0 : Number(normalized);
  }

  function formatMoney(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  }

  function safeMoneyAmount(value: unknown, fallback = 0): number {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
  }

  useEffect(() => {
    fetch("/api/workers")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setWorkers(data);
          return;
        }

        if (Array.isArray(data?.workers)) {
          setWorkers(data.workers);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function createWorker() {
    if (!canSubmit) return;

    await fetch("/api/workers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        dailyWageRate: parseAmount(dailyWageRate),
        openingBalance: parseAmount(openingBalance),
      }),
    })
      .then((r) => r.json())
      .then((p) => {
        if (p?.worker) setWorkers((s) => [...s, p.worker]);
      });

    setName("");
    setDailyWageRate("");
    setOpeningBalance("");
    setIsCreateOpen(false);
  }

  async function saveWorkerEdit() {
    if (!editingWorkerForm) return;

    const response = await fetch(`/api/workers/${editingWorkerForm.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingWorkerForm.name,
        dailyWageRate: Number(editingWorkerForm.dailyWageRate || 0),
        openingBalance: Number(editingWorkerForm.openingBalance || 0),
      }),
    });

    const payload = await response.json();
    if (response.ok && payload?.worker) {
      setWorkers((current) => current.map((worker) => (worker.id === payload.worker.id ? { ...worker, ...payload.worker } : worker)));
      setEditingWorker(null);
      setEditingWorkerForm(null);
    }
  }

  async function deleteWorker(workerId: string) {
    if (!window.confirm(text.workersDeleteConfirm)) return;

    const response = await fetch(`/api/workers/${workerId}`, { method: "DELETE" });
    if (response.ok) {
      setWorkers((current) => current.filter((worker) => worker.id !== workerId));
    }
  }

  async function clearWorkerDue(workerId: string) {
    if (!window.confirm("Mark this worker as cleared?")) return;

    const response = await fetch(`/api/workers/${workerId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ totalDue: 0 }),
    });

    if (response.ok) {
      setWorkers((current) =>
        current.map((worker) =>
          worker.id === workerId ? { ...worker, totalDue: 0 } : worker
        )
      );
    }
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl app-surface p-4">
        <h1 className="mb-1 text-2xl font-extrabold app-card-title">{text.workersHeading}</h1>
        <p className="text-sm app-muted">
          {text.workersHelp}
        </p>
      </div>

      <div className="rounded-2xl app-surface p-4">
        <button
          type="button"
          onClick={() => setIsCreateOpen((current) => !current)}
          className="min-h-[56px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 flex items-center justify-between rounded-xl app-button-primary px-4 text-left shadow-sm"
        >
          <span className="text-base font-bold">{text.addWorker}</span>
          <span className="text-sm font-semibold opacity-70">{isCreateOpen ? text.cancel : "Expand"}</span>
        </button>

        {isCreateOpen ? (
          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="worker-name" className="mb-1 block text-sm font-semibold app-card-title">
                {text.workerName}
              </label>
              <input
                id="worker-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Example: Ramesh Kumar"
                className="h-12 w-full rounded-lg app-input px-3"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label htmlFor="daily-wage" className="mb-1 block text-sm font-semibold app-card-title">
                  {text.dailyWage}
                </label>
                <input
                  id="daily-wage"
                  value={dailyWageRate}
                  onChange={(e) => setDailyWageRate(e.target.value)}
                  placeholder="Example: 700"
                  type="text"
                  inputMode="numeric"
                  className="h-12 w-full rounded-lg app-input px-3"
                />
              </div>

              <div>
                <label htmlFor="opening-balance" className="mb-1 block text-sm font-semibold app-card-title">
                  {text.openingBalance}
                </label>
                <input
                  id="opening-balance"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  placeholder="Example: 1500"
                  type="text"
                  inputMode="numeric"
                  className="h-12 w-full rounded-lg app-input px-3"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="min-h-[52px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 rounded-xl app-button-secondary font-bold"
              >
                {text.cancel}
              </button>
              <button
                onClick={createWorker}
                disabled={!canSubmit}
                className="min-h-[52px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 rounded-xl bg-emerald-600 text-lg font-bold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                {text.addWorker}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="space-y-3">
        {loading ? <p className="text-sm app-muted">{text.loadingWorkers}</p> : null}

        {!loading && workers.length === 0 ? (
          <div className="rounded-xl app-surface-soft p-4 text-sm app-muted">
            {text.noWorkers}
          </div>
        ) : null}

        {!loading
          ? workers.map((w) => (
              <div key={w.id} className="rounded-xl app-surface p-4 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold app-card-title">{w.name}</h3>
                    <p className="text-sm app-muted">{text.presentDays}: {w.presentDays}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase app-muted">{text.dailyWage}</p>
                    <p className="font-bold app-card-title">{formatMoney(w.dailyWageRate)}</p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm">
                  <div className="rounded-lg app-surface-soft p-2">
                    <p className="text-xs uppercase app-muted">{text.openingBalance}</p>
                    <p className="font-semibold app-card-title">{formatMoney(w.openingBalance)}</p>
                  </div>
                  <div className="rounded-lg border border-rose-200/60 bg-rose-50/70 p-2">
                    <p className="text-xs uppercase app-muted">{text.totalDue}</p>
                    <p className="font-semibold text-rose-700">{formatMoney(safeMoneyAmount(w.totalDue, w.openingBalance))}</p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                      type="button"
                      onClick={() => {
                        setEditingWorker(w);
                        setEditingWorkerForm({
                          id: w.id,
                          name: w.name,
                          dailyWageRate: String(w.dailyWageRate),
                          openingBalance: String(w.openingBalance),
                        });
                      }}
                      className="inline-flex min-h-[44px] max-w-xs w-full sm:w-auto items-center justify-center gap-2 rounded-xl app-button-secondary px-3 text-sm font-bold"
                    >
                    <PencilLine className="h-4 w-4" />
                    {text.edit}
                  </button>
                  <button
                    type="button"
                    onClick={() => clearWorkerDue(w.id)}
                    className="inline-flex min-h-[44px] max-w-xs w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-amber-400/25 bg-amber-500/15 px-3 text-sm font-bold text-amber-100"
                  >
                    Cleared
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteWorker(w.id)}
                    className="inline-flex min-h-[44px] max-w-xs w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/15 px-3 text-sm font-bold text-rose-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    {text.delete}
                  </button>
                </div>
              </div>
            ))
          : null}
      </div>

      {editingWorker && editingWorkerForm ? (
        <div className="fixed inset-0 z-50 flex items-end bg-slate-950/60 p-4 sm:items-center">
          <div className="w-full rounded-2xl app-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold app-card-title">{text.workersEdit}</h2>
              <button type="button" onClick={() => setEditingWorker(null)} className="rounded-full p-2 app-muted">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-semibold app-card-title">{text.workerName}</label>
                <input
                  value={editingWorkerForm.name}
                  onChange={(event) => setEditingWorkerForm((current) => current ? { ...current, name: event.target.value } : current)}
                  className="h-12 w-full rounded-lg app-input px-3"
                />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold app-card-title">{text.dailyWage}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={editingWorkerForm.dailyWageRate}
                    onChange={(event) => setEditingWorkerForm((current) => current ? { ...current, dailyWageRate: event.target.value } : current)}
                    className="h-12 w-full rounded-lg app-input px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold app-card-title">{text.openingBalance}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={editingWorkerForm.openingBalance}
                    onChange={(event) => setEditingWorkerForm((current) => current ? { ...current, openingBalance: event.target.value } : current)}
                    className="h-12 w-full rounded-lg app-input px-3"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditingWorker(null)} className="min-h-[52px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 rounded-xl app-button-secondary font-bold">
                  {text.cancel}
                </button>
                <button type="button" onClick={saveWorkerEdit} className="min-h-[52px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 rounded-xl app-button-primary font-bold">
                  {text.saveChanges}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
