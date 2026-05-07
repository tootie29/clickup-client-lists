"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ArrowUpDown, ExternalLink, X } from "lucide-react";
import type { CuTask, CuCustomField, CuStatus } from "@/lib/clickup";
import {
  getFieldValue,
  formatFieldValue,
  pickTableFieldIds,
  statusColor,
} from "@/lib/fields";

type SortKey = "name" | "status" | "updated" | string;
type SortDir = "asc" | "desc";

export default function ClientsTable({
  initialTasks,
  fields,
  statuses,
}: {
  initialTasks: CuTask[];
  fields: CuCustomField[];
  statuses: CuStatus[];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const colFieldIds = useMemo(() => pickTableFieldIds(fields), [fields]);
  const colFields = colFieldIds
    .map((id) => fields.find((f) => f.id === id)!)
    .filter(Boolean);

  const filtered = useMemo(() => {
    let out = initialTasks;

    if (statusFilter) {
      out = out.filter((t) => t.status?.status === statusFilter);
    }

    if (query.trim()) {
      const q = query.toLowerCase();
      out = out.filter((t) => {
        if (t.name.toLowerCase().includes(q)) return true;
        if (t.status?.status?.toLowerCase().includes(q)) return true;
        for (const f of colFields) {
          const v = formatFieldValue(f, getFieldValue(t, f.id)).toLowerCase();
          if (v.includes(q)) return true;
        }
        return false;
      });
    }

    out = [...out].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      let av: string | number = "";
      let bv: string | number = "";

      if (sortKey === "name") {
        av = a.name.toLowerCase();
        bv = b.name.toLowerCase();
      } else if (sortKey === "status") {
        av = a.status?.status?.toLowerCase() ?? "";
        bv = b.status?.status?.toLowerCase() ?? "";
      } else if (sortKey === "updated") {
        av = parseInt(a.date_updated || "0", 10);
        bv = parseInt(b.date_updated || "0", 10);
      } else {
        const f = fields.find((x) => x.id === sortKey);
        if (f) {
          av = formatFieldValue(f, getFieldValue(a, f.id)).toLowerCase();
          bv = formatFieldValue(f, getFieldValue(b, f.id)).toLowerCase();
        }
      }
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });

    return out;
  }, [initialTasks, query, statusFilter, sortKey, sortDir, colFields, fields]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const hasFilters = query || statusFilter;

  return (
    <section>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 py-6 sticky top-[73px] z-[5] bg-bg/95 backdrop-blur-sm">
        <div className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients, fields, status…"
            className="w-full rounded-lg border border-border bg-surface pl-9 pr-9 py-2 text-sm outline-none focus:border-border-strong focus:ring-2 focus:ring-accent/20 transition-all"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-fg-subtle hover:text-fg rounded transition-colors"
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-border-strong focus:ring-2 focus:ring-accent/20 transition-all"
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s.status} value={s.status}>
              {s.status}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button
            onClick={() => {
              setQuery("");
              setStatusFilter("");
            }}
            className="text-xs uppercase tracking-wider text-fg-muted hover:text-fg transition-colors px-2"
          >
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="border border-border-subtle rounded-xl overflow-hidden bg-surface shadow-card dark:shadow-card-dark">
        <div className="overflow-x-auto overscroll-x-contain">
          <table className="min-w-full w-max text-sm">
            <thead className="bg-surface-sunken/50 border-b border-border-subtle">
              <tr className="text-left">
                <Th
                  onClick={() => toggleSort("name")}
                  active={sortKey === "name"}
                  dir={sortDir}
                  sticky
                >
                  Client
                </Th>
                <Th
                  onClick={() => toggleSort("status")}
                  active={sortKey === "status"}
                  dir={sortDir}
                >
                  Status
                </Th>
                {colFields.map((f) => (
                  <Th
                    key={f.id}
                    onClick={() => toggleSort(f.id)}
                    active={sortKey === f.id}
                    dir={sortDir}
                  >
                    {f.name}
                  </Th>
                ))}
                <Th
                  onClick={() => toggleSort("updated")}
                  active={sortKey === "updated"}
                  dir={sortDir}
                  className="text-right"
                >
                  Updated
                </Th>
                <th className="w-12 px-3 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={colFields.length + 4}
                    className="px-4 py-16 text-center text-fg-subtle"
                  >
                    <p className="text-sm">No clients match your filters.</p>
                    {hasFilters && (
                      <button
                        onClick={() => {
                          setQuery("");
                          setStatusFilter("");
                        }}
                        className="mt-2 text-xs uppercase tracking-wider text-accent hover:underline"
                      >
                        Clear filters
                      </button>
                    )}
                  </td>
                </tr>
              )}
              {filtered.map((t) => (
                <tr
                  key={t.id}
                  className="border-b border-border-subtle last:border-0 hover:bg-surface-sunken/60 transition-colors group"
                >
                  <td className="sticky left-0 z-[1] bg-surface group-hover:bg-surface-sunken/60 transition-colors px-4 py-3 font-medium text-fg whitespace-nowrap shadow-[1px_0_0_0_rgb(var(--border-subtle))]">
                    <Link
                      href={`/clients/${t.id}`}
                      className="hover:text-accent transition-colors"
                    >
                      {t.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusPill status={t.status} />
                  </td>
                  {colFields.map((f) => {
                    const raw = getFieldValue(t, f.id);
                    const txt = formatFieldValue(f, raw);
                    return (
                      <td
                        key={f.id}
                        className="px-4 py-3 text-fg-muted whitespace-nowrap max-w-[320px] truncate"
                        title={typeof txt === "string" ? txt : undefined}
                      >
                        {f.type === "url" && txt ? (
                          <a
                            href={txt}
                            target="_blank"
                            rel="noopener"
                            className="text-accent hover:underline inline-flex items-center gap-1"
                          >
                            {txt.replace(/^https?:\/\//, "")}
                            <ExternalLink size={11} />
                          </a>
                        ) : (
                          txt || <span className="text-fg-subtle">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3 text-right text-fg-subtle font-mono text-xs whitespace-nowrap">
                    {t.date_updated
                      ? relativeTime(parseInt(t.date_updated, 10))
                      : ""}
                  </td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    <a
                      href={t.url}
                      target="_blank"
                      rel="noopener"
                      title="Open in ClickUp"
                      className="inline-flex p-1 text-fg-subtle opacity-0 group-hover:opacity-100 hover:text-fg transition-all"
                    >
                      <ExternalLink size={13} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-fg-subtle mt-4 font-mono">
        {filtered.length} of {initialTasks.length} shown
      </p>
    </section>
  );
}

function Th({
  children,
  onClick,
  active,
  dir,
  className = "",
  sticky,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  dir?: SortDir;
  className?: string;
  sticky?: boolean;
}) {
  const stickyClasses = sticky
    ? "sticky left-0 z-[2] bg-surface-sunken/95 backdrop-blur-sm shadow-[1px_0_0_0_rgb(var(--border-subtle))]"
    : "";
  return (
    <th
      className={`px-4 py-3 text-[10px] uppercase tracking-[0.12em] text-fg-muted font-semibold whitespace-nowrap ${stickyClasses} ${className}`}
    >
      <button
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 hover:text-fg transition-colors ${
          active ? "text-fg" : ""
        }`}
      >
        {children}
        <ArrowUpDown
          size={10}
          className={`transition-opacity ${active ? "opacity-80" : "opacity-30"}`}
        />
      </button>
    </th>
  );
}

function StatusPill({ status }: { status: { status: string; color: string } }) {
  if (!status) return null;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
      style={{
        backgroundColor: `${statusColor(status.color)}14`,
        color: statusColor(status.color),
        borderColor: `${statusColor(status.color)}30`,
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: statusColor(status.color) }}
      />
      {status.status}
    </span>
  );
}

function relativeTime(ms: number) {
  const diff = Date.now() - ms;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const d = Math.floor(hr / 24);
  if (d < 30) return `${d}d`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo`;
  return `${Math.floor(mo / 12)}y`;
}
