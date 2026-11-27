"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { loginAdminAction } from "../actions";

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState(loginAdminAction, { error: null });
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="mx-auto max-w-md py-12">
      <div className="rounded-[16px] border-2 border-[var(--color-ink)] bg-[var(--color-bg)] p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[var(--color-ink)]">Admin sign in</h1>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Kode Pagi Studio authorized team members only.
          </p>
        </div>

        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="block text-sm font-semibold text-[var(--color-ink)]">
              Email
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              className="w-full rounded-[10px] border border-[var(--color-border-strong)] px-3.5 py-2.5 text-[var(--color-ink)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-[var(--color-ink)]"
              >
                Password
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--color-blue-link)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span>{showPassword ? "Hide" : "Show"}</span>
              </button>
            </div>
            <input
              id="admin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              className="w-full rounded-[10px] border border-[var(--color-border-strong)] px-3.5 py-2.5 text-[var(--color-ink)]"
            />
          </div>

          {state.error && (
            <p role="alert" className="rounded-[8px] border border-[var(--color-terracotta)] bg-[var(--color-bg-warm)] px-3 py-2 text-sm font-semibold text-[var(--color-terracotta)]">
              {state.error}
            </p>
          )}

          <button type="submit" disabled={pending} aria-busy={pending} className="btn-primary w-full text-sm">
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

