import { redirect } from "next/navigation";
import { isAuthed } from "@/lib/auth";
import LoginForm from "./LoginForm";
import ThemeToggle from "@/components/ThemeToggle";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  if (await isAuthed()) redirect("/");

  return (
    <main className="min-h-screen relative flex items-center justify-center px-6 overflow-hidden">
      {/* Subtle background gradient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-30"
        style={{
          background:
            "radial-gradient(900px circle at 20% 0%, rgb(var(--accent) / 0.10), transparent 50%), radial-gradient(700px circle at 90% 100%, rgb(var(--accent) / 0.06), transparent 50%)",
        }}
      />

      <div className="absolute top-5 right-5 z-10">
        <ThemeToggle />
      </div>

      <div className="relative w-full max-w-sm animate-fade-in">
        <div className="mb-10">
          <p className="text-[10px] uppercase tracking-[0.22em] text-fg-subtle font-semibold mb-3">
            Internal
          </p>
          <h1 className="font-display text-5xl text-fg leading-tight">
            Clients
          </h1>
          <p className="text-fg-muted mt-3 text-sm">
            Enter the team password to continue.
          </p>
        </div>
        <LoginForm error={searchParams.error} />
        <p className="mt-10 text-[11px] text-fg-subtle font-mono">
          Synced with ClickUp · v0.1
        </p>
      </div>
    </main>
  );
}
