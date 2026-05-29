"use client";

import React, { useEffect, useState } from "react";
import { PencilLine, Trash2, X } from "lucide-react";
import { useDashboardLanguage } from "../language";

type Customer = { _id: string; name: string; mobile?: string; balance: number };

type CustomerEditForm = {
  id: string;
  name: string;
  mobile: string;
  balance: string;
};

export default function UdhaariPage() {
  const { text } = useDashboardLanguage();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [initialCredit, setInitialCredit] = useState("");
  const [mobile, setMobile] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [editingCustomerForm, setEditingCustomerForm] = useState<CustomerEditForm | null>(null);

  useEffect(() => {
    fetch("/api/customers")
      .then((r) => r.json())
      .then((data) => {
        if (data?.customers) setCustomers(data.customers);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function addCustomer() {
    setMessage(null);
    try {
      const resp = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          mobile: mobile.trim().length > 0 ? mobile.trim() : undefined,
          initialCredit: Number(initialCredit || 0),
        }),
      });
      const payload = await resp.json();

      if (!resp.ok || !payload?.customer) {
        throw new Error(payload?.error ?? text.customerActionError);
      }

      setCustomers((s) => [...s, payload.customer]);
      setName("");
      setMobile("");
      setInitialCredit("");
      setMessage(text.customerAdded);
    } catch {
      setMessage(text.customerActionError);
    }
  }

  async function credit(customerId: string, amount: number) {
    setMessage(null);
    try {
      const resp = await fetch("/api/customers/credit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customerId, amount }) });
      const p = await resp.json();
      if (!resp.ok || !p?.customer) {
        throw new Error(text.customerActionError);
      }
      setCustomers((s) => s.map((c) => c._id === p.customer._id ? p.customer : c));
    } catch {
      setMessage(text.customerActionError);
    }
  }

  async function collect(customerId: string, amount: number) {
    setMessage(null);
    try {
      const resp = await fetch("/api/customers/collect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customerId, amount }) });
      const p = await resp.json();
      if (!resp.ok || !p?.customer) {
        throw new Error(text.customerActionError);
      }
      setCustomers((s) => s.map((c) => c._id === p.customer._id ? p.customer : c));
    } catch {
      setMessage(text.customerActionError);
    }
  }

  function promptAmount(actionLabel: string): number | null {
    const rawValue = window.prompt(`${actionLabel} amount`, "100");

    if (rawValue === null) {
      return null;
    }

    const amount = Number(rawValue);
    if (!Number.isFinite(amount) || amount <= 0) {
      window.alert("Enter a valid amount greater than 0.");
      return null;
    }

    return amount;
  }

  async function saveCustomerEdit() {
    if (!editingCustomerForm) return;

    const response = await fetch(`/api/customers/${editingCustomerForm.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingCustomerForm.name,
        mobile: editingCustomerForm.mobile,
        balance: Number(editingCustomerForm.balance || 0),
      }),
    });

    const payload = await response.json();
    if (response.ok && payload?.customer) {
      setCustomers((current) => current.map((customer) => (customer._id === payload.customer._id ? payload.customer : customer)));
      setEditingCustomer(null);
      setEditingCustomerForm(null);
    }
  }

  async function deleteCustomer(customerId: string) {
    if (!window.confirm(text.customerDeleteConfirm)) return;

    const response = await fetch(`/api/customers/${customerId}`, { method: "DELETE" });
    if (response.ok) {
      setCustomers((current) => current.filter((customer) => customer._id !== customerId));
    }
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">{text.udhaariHeading}</h1>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm space-y-3">
        <div>
          <label htmlFor="customer-name" className="mb-1 block text-sm font-semibold text-slate-800">
            {text.customerName}
          </label>
          <input id="customer-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={text.customerNamePlaceholder} className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3" />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label htmlFor="initial-credit" className="mb-1 block text-sm font-semibold text-slate-800">
              {text.initialCredit}
            </label>
            <input
              id="initial-credit"
              value={initialCredit}
              onChange={(e) => setInitialCredit(e.target.value)}
              placeholder={text.customerInitialPlaceholder}
              type="text"
              inputMode="numeric"
              className="h-12 w-full border border-slate-300 bg-white px-3"
            />
          </div>
          <div>
            <label htmlFor="customer-mobile" className="mb-1 block text-sm font-semibold text-slate-800">
              {text.mobile} <span className="text-slate-500">(Optional)</span>
            </label>
            <input
              id="customer-mobile"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder={text.customerMobilePlaceholder}
              className="h-12 w-full border border-slate-300 bg-white px-3"
            />
          </div>
        </div>

        <button onClick={addCustomer} className="min-h-[56px] w-full rounded-xl bg-indigo-600 text-lg font-bold text-white">➕ {text.addCustomer}</button>
        {message ? <p className="text-sm font-medium text-slate-700">{message}</p> : null}
      </div>

      {loading ? <p className="text-sm text-slate-600">{text.udhaariLoading}</p> : (
        <div className="space-y-3">
          {customers.map((c) => (
            <div key={c._id} className="rounded-xl border border-slate-200 bg-white/85 p-4 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{c.name}</h3>
                <p className="text-sm text-slate-600">{c.mobile || "-"}</p>
                <p className="text-base font-bold text-red-600">💰 {text.due}: ₹{c.balance}</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={() => {
                    const amount = promptAmount(text.giveCredit);
                    if (amount !== null) {
                      void credit(c._id, amount);
                    }
                  }}
                  className="min-h-[56px] rounded-xl bg-rose-600 px-4 py-2 text-base font-bold text-white"
                >
                  +
                </button>
                <button
                  onClick={() => {
                    const amount = promptAmount(text.collectCash);
                    if (amount !== null) {
                      void collect(c._id, amount);
                    }
                  }}
                  className="min-h-[56px] rounded-xl bg-emerald-600 px-4 py-2 text-base font-bold text-white"
                >
                  -
                </button>
              </div>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCustomer(c);
                    setEditingCustomerForm({
                      id: c._id,
                      name: c.name,
                      mobile: c.mobile || "",
                      balance: String(c.balance),
                    });
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 text-sm font-bold text-sky-800"
                >
                  <PencilLine className="h-4 w-4" />
                  {text.edit}
                </button>
                <button
                  type="button"
                  onClick={() => deleteCustomer(c._id)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 text-sm font-bold text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                  {text.delete}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingCustomer && editingCustomerForm ? (
        <div className="fixed inset-0 z-50 flex items-end bg-slate-950/60 p-4 sm:items-center">
          <div className="mx-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">{text.customerEdit}</h2>
              <button type="button" onClick={() => setEditingCustomer(null)} className="rounded-full p-2 text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">{text.customerName}</label>
                <input
                  value={editingCustomerForm.name}
                  onChange={(event) => setEditingCustomerForm((current) => current ? { ...current, name: event.target.value } : current)}
                  className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">{text.mobile}</label>
                <input
                  value={editingCustomerForm.mobile}
                  onChange={(event) => setEditingCustomerForm((current) => current ? { ...current, mobile: event.target.value } : current)}
                  className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">{text.initialCredit}</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editingCustomerForm.balance}
                  onChange={(event) => setEditingCustomerForm((current) => current ? { ...current, balance: event.target.value } : current)}
                  className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditingCustomer(null)} className="min-h-[52px] flex-1 rounded-xl border border-slate-300 bg-slate-50 font-bold text-slate-700">
                  {text.cancel}
                </button>
                <button type="button" onClick={saveCustomerEdit} className="min-h-[52px] flex-1 rounded-xl bg-slate-900 font-bold text-white">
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
