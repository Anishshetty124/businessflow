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
  const [isAddOpen, setIsAddOpen] = useState(false);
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
    <section className="space-y-4 sm:space-y-5">
      <div className="rounded-2xl app-surface p-4 sm:rounded-3xl sm:p-5">
        <h1 className="text-2xl font-extrabold app-card-title sm:text-3xl">{text.udhaariHeading}</h1>
      </div>

      <div className="rounded-2xl app-surface p-4 sm:rounded-3xl sm:p-5">
        <button
          type="button"
          onClick={() => setIsAddOpen((current) => !current)}
          className="min-h-[56px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 flex items-center justify-between rounded-xl app-button-primary px-4 text-left text-lg font-bold"
        >
          <span>➕ Add New Customer Udhaarin</span>
          <span className="text-sm font-semibold opacity-70">{isAddOpen ? text.cancel : "Expand"}</span>
        </button>

        {isAddOpen ? (
          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="customer-name" className="mb-1 block text-sm font-semibold app-card-title">
                {text.customerName}
              </label>
              <input id="customer-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={text.customerNamePlaceholder} className="h-12 w-full rounded-lg app-input px-3" />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label htmlFor="initial-credit" className="mb-1 block text-sm font-semibold app-card-title">
                  {text.initialCredit}
                </label>
                <input
                  id="initial-credit"
                  value={initialCredit}
                  onChange={(e) => setInitialCredit(e.target.value)}
                  placeholder={text.customerInitialPlaceholder}
                  type="text"
                  inputMode="numeric"
                  className="h-12 w-full app-input px-3"
                />
              </div>
              <div>
                <label htmlFor="customer-mobile" className="mb-1 block text-sm font-semibold app-card-title">
                  {text.mobile} <span className="app-muted">(Optional)</span>
                </label>
                <input
                  id="customer-mobile"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder={text.customerMobilePlaceholder}
                  className="h-12 w-full app-input px-3"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={() => setIsAddOpen(false)} className="min-h-[52px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 rounded-xl app-button-secondary font-bold">
                {text.cancel}
              </button>
              <button onClick={addCustomer} className="min-h-[52px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 rounded-xl app-button-primary text-lg font-bold">➕ {text.addCustomer}</button>
            </div>

            {message ? <p className="text-sm font-medium app-muted">{message}</p> : null}
          </div>
        ) : null}
      </div>

      {loading ? <p className="text-sm app-muted">{text.udhaariLoading}</p> : (
        <div className="space-y-3">
          {customers.map((c) => (
            <div key={c._id} className="rounded-xl app-surface p-4 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold app-card-title">{c.name}</h3>
                <p className="text-sm app-muted">{c.mobile || "-"}</p>
                <p className="text-base font-bold text-rose-400">💰 {text.due}: ₹{c.balance}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row">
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

              <div className="mt-3 grid grid-cols-2 gap-2">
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
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl app-button-secondary px-3 text-sm font-bold"
                >
                  <PencilLine className="h-4 w-4" />
                  {text.edit}
                </button>
                <button
                  type="button"
                  onClick={() => deleteCustomer(c._id)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/15 px-3 text-sm font-bold text-rose-100"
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
        <div className="fixed inset-0 z-50 flex items-end bg-slate-950/60 p-3 sm:items-center sm:p-4">
          <div className="mx-auto w-full max-w-sm rounded-2xl app-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold app-card-title">{text.customerEdit}</h2>
              <button type="button" onClick={() => setEditingCustomer(null)} className="rounded-full p-2 app-muted">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-semibold app-card-title">{text.customerName}</label>
                <input
                  value={editingCustomerForm.name}
                  onChange={(event) => setEditingCustomerForm((current) => current ? { ...current, name: event.target.value } : current)}
                  className="h-12 w-full rounded-lg app-input px-3"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold app-card-title">{text.mobile}</label>
                <input
                  value={editingCustomerForm.mobile}
                  onChange={(event) => setEditingCustomerForm((current) => current ? { ...current, mobile: event.target.value } : current)}
                  className="h-12 w-full rounded-lg app-input px-3"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold app-card-title">{text.initialCredit}</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editingCustomerForm.balance}
                  onChange={(event) => setEditingCustomerForm((current) => current ? { ...current, balance: event.target.value } : current)}
                  className="h-12 w-full rounded-lg app-input px-3"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditingCustomer(null)} className="min-h-[52px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 rounded-xl app-button-secondary font-bold">
                  {text.cancel}
                </button>
                <button type="button" onClick={saveCustomerEdit} className="min-h-[52px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 rounded-xl app-button-primary font-bold">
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
