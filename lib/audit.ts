import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cached: SupabaseClient | null = null;

function client(): SupabaseClient | null {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "public" },
  });
  return cached;
}

export type AuditEntry = {
  actor: string;
  via: string;
  task_id: string;
  changes: string[];
  ok: boolean;
  error?: string | null;
};

export async function logAudit(entry: AuditEntry) {
  const line = formatLine(entry);
  if (entry.ok) console.log(line);
  else console.error(line);

  const sb = client();
  if (!sb) return;

  const { error } = await sb.from("audit_log").insert({
    actor: entry.actor,
    via: entry.via,
    task_id: entry.task_id,
    changes: entry.changes,
    ok: entry.ok,
    error: entry.error ?? null,
  });

  if (error) {
    console.error(`[audit] supabase insert failed: ${error.message}`);
  }
}

function formatLine(e: AuditEntry): string {
  const base = `[audit] ${new Date().toISOString()} actor=${e.actor} via=${e.via} task=${e.task_id} changes=[${e.changes.join(", ")}]`;
  return e.ok ? base : `${base} FAILED: ${e.error}`;
}

export type AuditRow = {
  id: number;
  ts: string;
  actor: string;
  via: string;
  task_id: string;
  changes: string[];
  ok: boolean;
  error: string | null;
};

export async function fetchAuditEntries(opts: {
  limit?: number;
  actor?: string;
  taskId?: string;
} = {}): Promise<{ rows: AuditRow[]; error: string | null }> {
  const sb = client();
  if (!sb) return { rows: [], error: "Supabase not configured" };

  let q = sb
    .from("audit_log")
    .select("*")
    .order("ts", { ascending: false })
    .limit(opts.limit ?? 200);

  if (opts.actor) q = q.eq("actor", opts.actor);
  if (opts.taskId) q = q.eq("task_id", opts.taskId);

  const { data, error } = await q;
  if (error) return { rows: [], error: error.message };
  return { rows: (data ?? []) as AuditRow[], error: null };
}

export async function fetchAuditActors(): Promise<string[]> {
  const sb = client();
  if (!sb) return [];
  const { data, error } = await sb
    .from("audit_log")
    .select("actor")
    .limit(1000);
  if (error || !data) return [];
  return Array.from(new Set(data.map((r: any) => r.actor))).sort();
}
