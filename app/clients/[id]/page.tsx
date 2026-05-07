import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { getTask, getListFields, getListMeta } from "@/lib/clickup";
import ClientEditor from "./ClientEditor";
import ThemeToggle from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function ClientDetailPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAuth();

  let task;
  try {
    task = await getTask(params.id);
  } catch {
    notFound();
  }

  const [fieldsRes, meta] = await Promise.all([getListFields(), getListMeta()]);

  return (
    <main className="min-h-screen">
      <header className="border-b border-border-subtle bg-surface/80 backdrop-blur-md sticky top-0 z-20">
        <div className="px-6 lg:px-10 py-5 flex items-center justify-between gap-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg transition-colors"
          >
            <ChevronLeft size={16} />
            Back to clients
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <a
              href={task.url}
              target="_blank"
              rel="noopener"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs uppercase tracking-wider text-fg-muted hover:text-fg hover:border-border-strong transition-colors"
            >
              Open in ClickUp <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </header>

      <div className="px-6 lg:px-10 py-10 max-w-4xl mx-auto">
        <ClientEditor
          task={task}
          fields={fieldsRes.fields ?? []}
          statuses={meta.statuses ?? []}
        />
      </div>
    </main>
  );
}
