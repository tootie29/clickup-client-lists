"use client";

import { useState } from "react";
import { ArrowRight, AlertCircle } from "lucide-react";

const ERROR_MESSAGES: Record<string, string> = {
  "1": "Incorrect password.",
  google_not_configured: "Google sign-in isn't configured yet.",
  google_state: "Sign-in expired. Please try again.",
  google_token: "Couldn't reach Google. Please try again.",
  google_userinfo: "Couldn't load your Google profile.",
  google_email: "Your Google email isn't verified.",
  google_unauthorized: "This Google account isn't authorized for this workspace.",
  google_access_denied: "Sign-in was cancelled.",
};

export default function LoginForm({ error }: { error?: string }) {
  const [pending, setPending] = useState<"password" | "google" | null>(null);

  const errorMessage =
    error && (ERROR_MESSAGES[error] || ERROR_MESSAGES[`google_${error}`] || "Sign-in failed.");

  return (
    <div className="space-y-4">
      <a
        href="/api/auth/google"
        onClick={() => setPending("google")}
        className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-border bg-surface text-fg text-sm font-medium py-2.5 hover:border-border-strong hover:bg-surface-sunken/40 transition-all disabled:opacity-60"
      >
        <GoogleIcon />
        {pending === "google" ? "Redirecting…" : "Continue with Google"}
      </a>

      <div className="relative flex items-center py-1">
        <div className="flex-1 border-t border-border-subtle" />
        <span className="mx-3 text-[10px] uppercase tracking-[0.18em] text-fg-subtle">or</span>
        <div className="flex-1 border-t border-border-subtle" />
      </div>

      <form
        action="/api/auth/login"
        method="POST"
        onSubmit={() => setPending("password")}
        className="space-y-3"
      >
        <div>
          <label
            htmlFor="password"
            className="block text-[10px] uppercase tracking-[0.18em] text-fg-muted mb-2 font-semibold"
          >
            Team password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-border-strong focus:ring-2 focus:ring-accent/20 transition-all"
          />
        </div>

        <button
          type="submit"
          disabled={pending !== null}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-fg text-bg text-sm font-medium py-2.5 hover:opacity-90 transition-all disabled:opacity-60 group"
        >
          {pending === "password" ? "Signing in…" : (
            <>
              Continue
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>
      </form>

      {errorMessage && (
        <div className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-lg px-3 py-2.5">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden>
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}
