"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type AccountClientProps = {
  shopName: string;
  email: string;
};

export default function AccountClient({ shopName, email }: AccountClientProps) {
  const router = useRouter();
  const [nextShopName, setNextShopName] = useState(shopName);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setNextShopName(shopName);
  }, [shopName]);

  async function handleSaveShopName() {
    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ shopName: nextShopName }),
      });

      const payload = (await response.json()) as
        | { success: true; message: string }
        | { success: false; error: string };

      if (!response.ok || !payload.success) {
        throw new Error(payload.success ? "Unable to update shop name." : payload.error);
      }

      setMessage(payload.message);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update shop name.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <section className="space-y-4 sm:space-y-5">
      <div className="rounded-2xl app-surface p-4 sm:rounded-[1.75rem] sm:p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] app-muted">Account Management</p>
        <h1 className="mt-2 text-2xl font-black tracking-tight app-card-title sm:text-3xl">Account details</h1>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl app-surface p-4 sm:rounded-[1.5rem] sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] app-muted">Shop Name</p>
          <input
            value={nextShopName}
            onChange={(event) => setNextShopName(event.target.value)}
            className="mt-3 h-12 w-full rounded-2xl app-input px-4 text-base"
            placeholder="Enter shop name"
          />
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleSaveShopName()}
              disabled={saving}
              className="inline-flex min-h-[48px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 items-center justify-center rounded-2xl app-button-primary px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
            >
              {saving ? "Saving..." : "Save shop name"}
            </button>
            <button
              type="button"
              onClick={() => setNextShopName(shopName)}
              className="inline-flex min-h-[48px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 items-center justify-center rounded-2xl app-button-secondary px-5 text-sm font-semibold"
            >
              Reset
            </button>
          </div>
          {message ? <p className="mt-3 text-sm app-muted">{message}</p> : null}
        </div>

        <div className="rounded-2xl app-surface p-4 sm:rounded-[1.5rem] sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] app-muted">Login Email</p>
          <p className="mt-2 break-words text-lg font-bold app-card-title">{email}</p>
        </div>
      </div>

      <div className="rounded-2xl app-surface p-4 sm:rounded-[1.75rem] sm:p-5">
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[52px] max-w-xs w-full sm:w-auto mx-auto sm:mx-0 items-center justify-center rounded-2xl app-button-primary px-5 text-sm font-semibold"
        >
          Logout
        </button>
      </div>
    </section>
  );
}