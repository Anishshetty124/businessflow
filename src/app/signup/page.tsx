"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Loader2,
  LockKeyhole,
  Mail,
  Store,
  Sparkles,
} from "lucide-react";

type SignupResponse =
  | {
      success: true;
      message: string;
      merchant: {
        id: string;
        shopName: string;
        email: string;
      };
    }
  | {
      success: false;
      error: string;
    };

type SignupFieldErrors = {
  shopName?: string;
  email?: string;
  password?: string;
};

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function SignupPage() {
  const router = useRouter();
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<SignupFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const nextFieldErrors: SignupFieldErrors = {};
    const trimmedShopName = shopName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedShopName.length < 2) {
      nextFieldErrors.shopName = "Shop name must be at least 2 characters.";
    }

    if (!isValidEmail(trimmedEmail)) {
      nextFieldErrors.email = "Enter a valid email address.";
    }

    if (password.length < 8) {
      nextFieldErrors.password = "Password must be at least 8 characters.";
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          shopName: trimmedShopName,
          email: trimmedEmail,
          password,
        }),
      });

      const payload = (await response.json()) as SignupResponse;

      if (!response.ok || !payload.success) {
        throw new Error(
          payload.success ? "Unable to create account right now." : payload.error
        );
      }

      router.replace("/closing");
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to create account right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputBase =
    "h-14 w-full rounded-2xl border bg-white/5 px-4 text-base text-white outline-none transition placeholder:text-white/35 focus:bg-white/8";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-5 py-8 sm:px-8 lg:px-10">
      <div className="grid w-full gap-6 rounded-[2rem] border border-white/10 bg-white/5 p-4 shadow-2xl shadow-black/20 backdrop-blur-xl lg:grid-cols-[0.95fr_1.05fr] sm:p-6">
        <section className="flex flex-col justify-between rounded-[1.75rem] border border-white/10 bg-[radial-gradient(circle_at_top,rgba(93,215,198,0.18),transparent_45%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6">
          <div className="space-y-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to BusinessFlow
            </Link>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.3em] text-accent">
              <Sparkles className="h-3.5 w-3.5" />
              Merchant onboarding
            </div>
            <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Create a merchant account and start your first closing flow.
            </h1>
            <p className="max-w-xl text-sm leading-7 text-muted sm:text-base">
              Each account gets its own isolated workers, payouts, and signature
              records. Signup creates the secure session cookie automatically.
            </p>
          </div>

          <div className="mt-10 grid gap-3 text-sm text-muted sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              HTTP-only JWT session on signup
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              Fully isolated merchant data
            </div>
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-white/10 bg-panel/80 p-6">
          <div className="mb-6 space-y-2">
            <p className="text-sm uppercase tracking-[0.3em] text-muted">Signup</p>
            <h2 className="text-2xl font-semibold text-white">Open your shop account</h2>
            <p className="text-sm leading-6 text-muted">
              Use a real email you control so you can return to the merchant session later.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-2">
              <span className="flex items-center gap-2 text-sm font-medium text-white">
                <Store className="h-4 w-4 text-accent" />
                Shop name
              </span>
              <input
                value={shopName}
                onChange={(event) => setShopName(event.target.value)}
                type="text"
                autoComplete="organization"
                className={`${inputBase} ${fieldErrors.shopName ? "border-red-400/60" : "border-white/10"}`}
                placeholder="Bharat Wholesale Traders"
                aria-invalid={Boolean(fieldErrors.shopName)}
              />
              {fieldErrors.shopName ? (
                <p className="text-sm text-red-200">{fieldErrors.shopName}</p>
              ) : null}
            </label>

            <label className="block space-y-2">
              <span className="flex items-center gap-2 text-sm font-medium text-white">
                <Mail className="h-4 w-4 text-accent" />
                Email address
              </span>
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                autoComplete="email"
                className={`${inputBase} ${fieldErrors.email ? "border-red-400/60" : "border-white/10"}`}
                placeholder="owner@yourshop.com"
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email ? (
                <p className="text-sm text-red-200">{fieldErrors.email}</p>
              ) : null}
            </label>

            <label className="block space-y-2">
              <span className="flex items-center gap-2 text-sm font-medium text-white">
                <LockKeyhole className="h-4 w-4 text-accent" />
                Password
              </span>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                autoComplete="new-password"
                className={`${inputBase} ${fieldErrors.password ? "border-red-400/60" : "border-white/10"}`}
                placeholder="Create a password"
                aria-invalid={Boolean(fieldErrors.password)}
              />
              {fieldErrors.password ? (
                <p className="text-sm text-red-200">{fieldErrors.password}</p>
              ) : null}
            </label>

            {formError ? (
              <div className="rounded-2xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                {formError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isSubmitting ? "Creating account" : "Create merchant account"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-accent transition hover:text-accent/80">
              Sign in here
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}