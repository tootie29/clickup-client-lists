import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, AlertCircle, Check, ExternalLink } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { fetchAuditEntries, fetchAuditActors } from "@/lib/audit";
import ThemeToggle from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: { actor?: string; task?: string };
}) {
  const session = await requireAuth();
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
  const userEmail = session.email?.toLowerCase();

  if (!adminEmail || userEmail !== adminEmail) {
    redirect("/");
  }

  const [{ rows, error }, actors] = await Promise.all([
    fetchAuditEntries({
      limit: 200,
      actor: searchParams.actor,
      taskId: searchParams.task,
    }),
    fetchAuditActors(),
  ]);

  return (
    <main className="min-h-screen">
      <header className="border-b border-border-subtle bg-surface/80 backdrop-blur-md sticky top-0 z-20">
        <div className="px-6 lg:px-10 py-5 flex items-center justify-between gap-6">
          <div className="flex items-baseline gap-4 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg transition-colors"
            >
              <ChevronLeft size={16} />
              Back to clients
            </Link>
            <h1 className="font-display text-2xl text-fg leading-none">
              Audit log
            </h1>
            <span className="text-xs text-fg-subtle font-mono whitespace-nowrap">
              {rows.length} {rows.length === 1 ? "entry" : "entries"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="px-6 lg:px-10 py-6 pb-20 max-w-6xl mx-auto">
        {error ? (
          <div className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-lg px-3 py-2.5 mb-6">
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <Filters
          actors={actors}
          activeActor={searchParams.actor}
          activeTask={searchParams.task}
        />

        <div className="border border-border-subtle rounded-xl overflow-hidden bg-surface shadow-card dark:shadow-card-dark mt-5">
          <div className="overflow-x-auto">
            <table className="min-w-full w-max text-sm">
              <thead className="bg-surface-sunken/50 border-b border-border-subtle">
                <tr className="text-left">
                  <Th>When</Th>
                  <Th>Actor</Th>
                  <Th>Via</Th>
                  <Th>Task</Th>
                  <Th>Changes</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-16 text-center text-fg-subtle text-sm"
                    >
                      {error
                        ? "Audit log unavailable."
                        : "No audit entries match your filters yet. Make an edit and they'll appear here."}
                    </td>
                  </tr>
                )}
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-border-subtle last:border-0 hover:bg-surface-sunken/60 transition-colors"
                  >
                    <td className="px-4 py-3 text-fg-muted font-mono text-xs whitespace-nowrap">
                      {formatTs(r.ts)}
                    </td>
                    <td className="px-4 py-3 text-fg whitespace-nowrap">
                      {r.actor}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-block text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded font-medium ${
                          r.via === "google"
                            ? "bg-accent/15 text-accent"
                            : "bg-surface-sunken text-fg-muted border border-border-subtle"
                        }`}
                      >
                        {r.via}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Link
                        href={`/clients/${r.task_id}`}
                        className="inline-flex items-center gap-1 text-accent hover:underline font-mono text-xs"
                      >
                        {r.task_id}
                        <ExternalLink size={11} />
                      </Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1">
                        {r.changes.map((c, i) => (
                          <span
                            key={i}
                            className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface-sunken text-fg-muted border border-border-subtle"
                          >
                            {c}
                          </span>
                        ))}
                        {r.changes.length === 0 && (
                          <span className="text-fg-subtle text-xs">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {r.ok ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs">
                          <Check size={12} />
                          ok
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 text-xs"
                          title={r.error ?? ""}
                        >
                          <AlertCircle size={12} />
                          failed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-xs text-fg-subtle mt-4 font-mono">
          Showing newest {rows.length} of recent entries
          {searchParams.actor || searchParams.task
            ? " (filtered)"
            : ""}
          .
        </p>
      </div>
    </main>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-3 text-[10px] uppercase tracking-[0.12em] text-fg-muted font-semibold whitespace-nowrap">
      {children}
    </th>
  );
}

function Filters({
  actors,
  activeActor,
  activeTask,
}: {
  actors: string[];
  activeActor?: string;
  activeTask?: string;
}) {
  const hasFilter = !!(activeActor || activeTask);

  return (
    <form className="flex flex-wrap items-end gap-3" action="/audit" method="GET">
      <div>
        <label className="block text-[10px] uppercase tracking-[0.18em] text-fg-muted mb-1.5 font-semibold">
          Actor
        </label>
        <select
          name="actor"
          defaultValue={activeActor ?? ""}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-border-strong focus:ring-2 focus:ring-accent/20 transition-all"
        >
          <option value="">All actors</option>
          {actors.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>
      <div className="flex-1 min-w-[200px]">
        <label className="block text-[10px] uppercase tracking-[0.18em] text-fg-muted mb-1.5 font-semibold">
          Task ID
        </label>
        <input
          name="task"
          defaultValue={activeTask ?? ""}
          placeholder="86dyfc7c8"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-mono outline-none focus:border-border-strong focus:ring-2 focus:ring-accent/20 transition-all"
        />
      </div>
      <button
        type="submit"
        className="inline-flex items-center justify-center rounded-lg bg-fg text-bg text-sm font-medium px-4 py-2 hover:opacity-90 transition-all"
      >
        Apply
      </button>
      {hasFilter && (
        <Link
          href="/audit"
          className="inline-flex items-center justify-center rounded-lg border border-border text-fg-muted text-sm px-4 py-2 hover:border-border-strong hover:text-fg transition-all"
        >
          Clear
        </Link>
      )}
    </form>
  );
}

function formatTs(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
