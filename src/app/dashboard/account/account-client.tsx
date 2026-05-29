"use client";

import { useRouter } from "next/navigation";

type AccountClientProps = {
  shopName: string;
  email: string;
};

export default function AccountClient({ shopName, email }: AccountClientProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <section className="space-y-4">
      <div className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-5 shadow-sm shadow-slate-200/50">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Account Management</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Account details</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[1.5rem] border border-slate-200 bg-white/90 p-5 shadow-sm shadow-slate-200/50">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Shop Name</p>
          <p className="mt-2 text-lg font-bold text-slate-900">{shopName}</p>
        </div>

        <div className="rounded-[1.5rem] border border-slate-200 bg-white/90 p-5 shadow-sm shadow-slate-200/50">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Login Email</p>
          <p className="mt-2 text-lg font-bold text-slate-900">{email}</p>
        </div>
      </div>

      <div className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-5 shadow-sm shadow-slate-200/50">
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[52px] items-center justify-center rounded-2xl bg-slate-950 px-5 text-sm font-semibold text-white shadow-sm"
        >
          Logout
        </button>
      </div>
    </section>
  );
}