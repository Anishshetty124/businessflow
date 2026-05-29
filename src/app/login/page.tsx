"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Loader2, LockKeyhole, Mail } from "lucide-react";

type LoginResponse =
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

type LoginFieldErrors = {
  email?: string;
  password?: string;
};

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const nextFieldErrors: LoginFieldErrors = {};
    const trimmedEmail = email.trim().toLowerCase();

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
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const payload = (await response.json()) as LoginResponse;

      if (!response.ok || !payload.success) {
        throw new Error(
          payload.success ? "Unable to sign in right now." : payload.error
        );
      }

      router.replace("/closing");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Unable to sign in right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputBase =
    "h-14 w-full rounded-2xl border bg-white/5 px-4 text-base text-white outline-none transition placeholder:text-white/35 focus:bg-white/8";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center px-5 py-8 sm:px-8 lg:px-10">
      <div className="w-full rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-6">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
          <p className="text-xs uppercase tracking-[0.35em] text-muted">Merchant sign in</p>
        </div>

        <div className="mb-6 space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Sign in</h1>
          <p className="text-sm leading-6 text-muted">Use your merchant email and password to open your shop dashboard.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
            {fieldErrors.email ? <p className="text-sm text-red-200">{fieldErrors.email}</p> : null}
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
              autoComplete="current-password"
              className={`${inputBase} ${fieldErrors.password ? "border-red-400/60" : "border-white/10"}`}
              placeholder="Enter your password"
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password ? <p className="text-sm text-red-200">{fieldErrors.password}</p> : null}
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
            {isSubmitting ? "Signing in" : "Sign in to BusinessFlow"}
          </button>

          <p className="mt-5 text-center text-sm text-muted">
            Need an account?{" "}
            <Link href="/signup" className="font-medium text-accent transition hover:text-accent/80">
              Create one here
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}