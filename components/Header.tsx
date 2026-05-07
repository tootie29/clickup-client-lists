import Link from "next/link";
import { LogOut, ScrollText } from "lucide-react";
import { getSession } from "@/lib/auth";
import ThemeToggle from "./ThemeToggle";

export default async function Header({
  listName,
  count,
}: {
  listName: string;
  count: number;
}) {
  const session = await getSession();
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
  const isAdmin = !!adminEmail && session.email?.toLowerCase() === adminEmail;

  return (
    <header className="border-b border-border-subtle bg-surface/80 backdrop-blur-md sticky top-0 z-20">
      <div className="px-6 lg:px-10 py-5 flex items-center justify-between gap-6">
        <div className="flex items-baseline gap-4 min-w-0">
          <p className="hidden sm:block text-[10px] uppercase tracking-[0.22em] text-fg-subtle font-medium">
            Internal · Master List
          </p>
          <h1 className="font-display text-2xl text-fg leading-none truncate">
            {listName}
          </h1>
          <span className="text-xs text-fg-subtle font-mono whitespace-nowrap">
            {count} {count === 1 ? "client" : "clients"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link
              href="/audit"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs uppercase tracking-wider text-fg-muted hover:text-fg hover:border-border-strong transition-colors"
            >
              <ScrollText size={12} />
              Audit
            </Link>
          )}
          <ThemeToggle />
          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs uppercase tracking-wider text-fg-muted hover:text-fg hover:border-border-strong transition-colors"
            >
              <LogOut size={12} />
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
