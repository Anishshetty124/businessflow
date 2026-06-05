"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Loader2, LockKeyhole, Mail, Moon, SunMedium, Eye, EyeOff } from "lucide-react";
import { useAppTheme } from "../theme";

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
  const { theme, toggleTheme } = useAppTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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

      router.replace("/dashboard");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Unable to sign in right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputBase =
    "h-14 w-full rounded-2xl app-input px-4 text-base outline-none transition placeholder:text-[color-mix(in_srgb,var(--muted)_70%,transparent)] focus:border-[color-mix(in_srgb,var(--accent)_60%,transparent)]";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-start px-4 py-4 sm:items-center sm:px-6 sm:py-8 lg:px-10">
      <div className="w-full rounded-[1.5rem] app-surface p-4 backdrop-blur-xl sm:rounded-[2rem] sm:p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full app-button-secondary px-3 text-sm font-medium app-muted transition-colors hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Back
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

        <div className="mb-6 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight app-card-title sm:text-4xl">Sign in</h1>
          <p className="text-sm leading-6 app-muted">Use your merchant email and password to open your shop dashboard.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
            {fieldErrors.email ? <p className="text-sm text-red-500">{fieldErrors.email}</p> : null}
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
                autoComplete="current-password"
                className={`${inputBase} pr-12 ${fieldErrors.password ? "border-red-400/60" : "border-white/10"}`}
                placeholder="Enter your password"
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
            {fieldErrors.password ? <p className="text-sm text-red-500">{fieldErrors.password}</p> : null}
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
            {isSubmitting ? "Signing in" : "Sign in to BusinessFlow"}
          </button>

          <p className="mt-5 text-center text-sm app-muted">
            Need an account?{" "}
            <Link href="/signup" className="font-medium text-accent transition hover:opacity-80">
              Create one here
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}