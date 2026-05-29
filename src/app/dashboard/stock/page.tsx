"use client";

import React, { useEffect, useState } from "react";
import { PencilLine, Trash2, X } from "lucide-react";
import { useDashboardLanguage } from "../language";

type Item = { itemName: string; unopenedCount: number };
type EditableItem = Item & { originalName: string };

export default function StockPage() {
  const { text } = useDashboardLanguage();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCount, setNewItemCount] = useState("");
  const [editingItem, setEditingItem] = useState<EditableItem | null>(null);
  const [editingItemCount, setEditingItemCount] = useState("");

  function promptQuantity(message: string): number | null {
    const rawValue = window.prompt(message, "1");

    if (rawValue === null) {
      return null;
    }

    const quantity = Number(rawValue);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      window.alert("Enter a valid quantity greater than 0.");
      return null;
    }

    return quantity;
  }

  useEffect(() => {
    fetch("/api/inventory/list")
      .then((r) => r.json())
      .then((data) => {
        if (data?.items) setItems(data.items);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function addStock() {
    const itemName = newItemName.trim();
    const count = Number(newItemCount);

    if (!itemName || !Number.isFinite(count) || count < 0) return;

    const response = await fetch("/api/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemName, delta: count }),
    });

    if (response.ok) {
      setItems((current) => {
        const existing = current.find((entry) => entry.itemName.toLowerCase() === itemName.toLowerCase());
        if (existing) {
          return current.map((entry) =>
            entry.itemName.toLowerCase() === itemName.toLowerCase()
              ? { ...entry, unopenedCount: entry.unopenedCount + count }
              : entry
          );
        }

        return [...current, { itemName, unopenedCount: count }];
      });

      setNewItemName("");
      setNewItemCount("");
      setIsAddOpen(false);
    }
  }

  async function changeStock(itemName: string, delta: number) {
    const actionMessage = delta > 0 ? `Add more ${itemName}` : `Remove ${itemName}`;
    const quantity = promptQuantity(actionMessage);

    if (quantity === null) {
      return;
    }

    const response = await fetch("/api/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemName, delta: quantity * delta }),
    });

    if (response.ok) {
      setItems((current) =>
        current.map((item) =>
          item.itemName.toLowerCase() === itemName.toLowerCase()
            ? { ...item, unopenedCount: Math.max(0, item.unopenedCount + quantity * delta) }
            : item
        )
      );
    }
  }

  async function saveItemEdit() {
    if (!editingItem) return;

    const response = await fetch("/api/inventory/item", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        originalName: editingItem.originalName,
        itemName: editingItem.itemName,
        unopenedCount: Number(editingItemCount || 0),
      }),
    });

    if (response.ok) {
      setItems((current) =>
        current.map((item) =>
          item.itemName === editingItem.originalName
            ? { itemName: editingItem.itemName, unopenedCount: Number(editingItemCount || 0) }
            : item
        )
      );
      setEditingItem(null);
      setEditingItemCount("");
    }
  }

  async function deleteItem(itemName: string) {
    if (!window.confirm(text.stockDeleteConfirm)) return;

    const response = await fetch("/api/inventory/item", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemName }),
    });

    if (response.ok) {
      setItems((current) => current.filter((item) => item.itemName !== itemName));
    }
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm">
        <h1 className="mb-1 text-2xl font-extrabold text-slate-900">{text.stockHeading}</h1>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm">
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="min-h-[60px] w-full rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm"
        >
          📦 {text.stockTake}
        </button>
      </div>

      {loading ? <p className="text-sm text-slate-600">Loading...</p> : (
        <div className="space-y-3">
          {items.map((it) => (
            <div key={it.itemName} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white/85 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{it.itemName}</h3>
                <p className="text-sm text-slate-600">Count: {it.unopenedCount}</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void changeStock(it.itemName, 1)}
                  className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-base font-bold text-white"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => void changeStock(it.itemName, -1)}
                  className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-base font-bold text-white"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem({ ...it, originalName: it.itemName });
                    setEditingItemCount(String(it.unopenedCount));
                  }}
                  className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 text-base font-bold text-sky-800"
                >
                  <PencilLine className="h-4 w-4" />
                  {text.edit}
                </button>
                <button
                  type="button"
                  onClick={() => deleteItem(it.itemName)}
                  className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-base font-bold text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                  {text.delete}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingItem ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <div className="mx-auto w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">{text.stockEdit}</h2>
              <button type="button" onClick={() => setEditingItem(null)} className="rounded-full p-2 text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">Item Name</label>
                <input
                  value={editingItem.itemName}
                  onChange={(event) => setEditingItem((current) => current ? { ...current, itemName: event.target.value } : current)}
                  className="h-12 w-full border border-slate-300 bg-white px-3"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">Opening Count</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editingItemCount}
                  onChange={(event) => setEditingItemCount(event.target.value)}
                  className="h-12 w-full border border-slate-300 bg-white px-3"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditingItem(null)} className="min-h-[52px] flex-1 rounded-xl border border-slate-300 bg-slate-50 font-bold text-slate-700">
                  {text.cancel}
                </button>
                <button type="button" onClick={saveItemEdit} className="min-h-[52px] flex-1 rounded-xl bg-slate-900 font-bold text-white">
                  {text.saveChanges}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {isAddOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">{text.stockTake}</h2>
              <button type="button" onClick={() => setIsAddOpen(false)} className="rounded-full p-2 text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">Item Name</label>
                <input
                  value={newItemName}
                  onChange={(event) => setNewItemName(event.target.value)}
                  className="h-12 w-full border border-slate-300 bg-white px-3"
                  placeholder="Example: Cement"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-800">Opening Count</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={newItemCount}
                  onChange={(event) => setNewItemCount(event.target.value)}
                  className="h-12 w-full border border-slate-300 bg-white px-3"
                  placeholder="Example: 120"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setIsAddOpen(false)} className="min-h-[52px] flex-1 rounded-xl border border-slate-300 bg-slate-50 font-bold text-slate-700">
                  {text.cancel}
                </button>
                <button type="button" onClick={addStock} className="min-h-[52px] flex-1 rounded-xl bg-slate-900 font-bold text-white">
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
