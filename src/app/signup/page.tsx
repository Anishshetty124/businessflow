"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Loader2,
  LockKeyhole,
  Mail,
  Moon,
  Store,
  Sparkles,
  SunMedium,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAppTheme } from "../theme";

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
  const { theme, toggleTheme } = useAppTheme();
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    "h-14 w-full rounded-2xl app-input px-4 text-base outline-none transition placeholder:text-[color-mix(in_srgb,var(--muted)_70%,transparent)] focus:border-[color-mix(in_srgb,var(--accent)_60%,transparent)]";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl items-start px-4 py-4 sm:items-center sm:px-6 sm:py-8 lg:px-10">
      <div className="grid w-full gap-4 rounded-[1.5rem] app-surface p-4 backdrop-blur-xl sm:gap-6 sm:rounded-[2rem] sm:p-6 lg:grid-cols-[0.95fr_1.05fr]">
        <section className="flex flex-col justify-between rounded-[1.75rem] app-surface-soft bg-[radial-gradient(circle_at_top,color-mix(in_srgb,var(--accent-2)_18%,transparent),transparent_45%),linear-gradient(180deg,color-mix(in_srgb,var(--panel)_96%,transparent),color-mix(in_srgb,var(--panel-strong)_94%,transparent))] p-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-full app-button-secondary px-3 text-sm app-muted transition-colors hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to BusinessFlow
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex min-h-11 items-center gap-2 rounded-full app-button-secondary px-3 py-2 text-xs font-semibold"
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              >
                {theme === "dark" ? <SunMedium className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {theme === "dark" ? "Light" : "Dark"}
              </button>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.3em] text-accent">
              <Sparkles className="h-3.5 w-3.5" />
              Merchant onboarding
            </div>
            <h1 className="max-w-xl text-3xl font-semibold tracking-tight app-card-title sm:text-5xl">
              Create a merchant account and start your first closing flow.
            </h1>
            <p className="max-w-xl text-sm leading-7 app-muted sm:text-base">
              Each account gets its own isolated workers, payouts, and signature
              records. Signup creates the secure session cookie automatically.
            </p>
          </div>

          <div className="mt-8 grid gap-3 text-sm app-muted sm:mt-10 sm:grid-cols-2">
            <div className="rounded-2xl app-surface-soft p-4">
              HTTP-only JWT session on signup
            </div>
            <div className="rounded-2xl app-surface-soft p-4">
              Fully isolated merchant data
            </div>
          </div>
        </section>

        <section className="rounded-[1.5rem] app-surface p-4 sm:rounded-[1.75rem] sm:p-6">
          <div className="mb-6 space-y-2">
            <p className="text-sm uppercase tracking-[0.3em] app-muted">Signup</p>
            <h2 className="text-xl font-semibold app-card-title sm:text-2xl">Open your shop account</h2>
            <p className="text-sm leading-6 app-muted">
              Use a real email you control so you can return to the merchant session later.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-2">
              <span className="flex items-center gap-2 text-sm font-medium app-card-title">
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
                <p className="text-sm text-red-500">{fieldErrors.shopName}</p>
              ) : null}
            </label>

            <label className="block space-y-2">
              <span className="flex items-center gap-2 text-sm font-medium app-card-title">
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
                <p className="text-sm text-red-500">{fieldErrors.email}</p>
              ) : null}
            </label>

            <label className="block space-y-2">
              <span className="flex items-center gap-2 text-sm font-medium app-card-title">
                <LockKeyhole className="h-4 w-4 text-accent" />
                Password
              </span>
              <div className="relative">
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className={`${inputBase} pr-12 ${fieldErrors.password ? "border-red-400/60" : "border-white/10"}`}
                  placeholder="Create a password"
                  aria-invalid={Boolean(fieldErrors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex min-h-10 items-center justify-center rounded-md p-2 text-sm text-muted"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="text-sm text-red-500">{fieldErrors.password}</p>
              ) : null}
            </label>

            {formError ? (
              <div className="rounded-2xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-700">
                {formError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-14 max-w-xs w-full sm:w-auto mx-auto sm:mx-0 items-center justify-center gap-2 rounded-2xl app-button-primary px-5 text-sm font-semibold transition active:scale-[0.99] hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isSubmitting ? "Creating account" : "Create merchant account"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm app-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-accent transition hover:opacity-80">
              Sign in here
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}