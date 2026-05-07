"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, AlertCircle, Loader2, ExternalLink } from "lucide-react";
import type { CuTask, CuCustomField, CuStatus } from "@/lib/clickup";
import { getFieldValue, statusColor } from "@/lib/fields";

type Patch = {
  name?: string;
  status?: string;
  description?: string;
  custom_fields?: { id: string; value: any }[];
};

export default function ClientEditor({
  task,
  fields,
  statuses,
}: {
  task: CuTask;
  fields: CuCustomField[];
  statuses: CuStatus[];
}) {
  const router = useRouter();
  const [name, setName] = useState(task.name);
  const [status, setStatus] = useState(task.status?.status ?? "");
  const [description, setDescription] = useState(task.description ?? "");

  const [fieldValues, setFieldValues] = useState<Record<string, any>>(() => {
    const m: Record<string, any> = {};
    for (const f of fields) m[f.id] = normalizeForInput(f, getFieldValue(task, f.id));
    return m;
  });

  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentStatus = statuses.find((s) => s.status === status);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const patch: Patch = {
        name,
        status,
        description,
        custom_fields: fields
          .map((f) => ({ id: f.id, value: denormalizeForApi(f, fieldValues[f.id]) }))
          .filter((cf) => cf.value !== undefined),
      };

      const res = await fetch(`/api/clients/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }

      setSavedAt(Date.now());
      router.refresh();
    } catch (err: any) {
      setError(err.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-10 pb-24 animate-fade-in">
      <div>
        <p className="text-[10px] uppercase tracking-[0.22em] text-fg-subtle font-semibold mb-3">
          Client
        </p>
        <Editable
          display={
            <span className="font-display text-4xl md:text-5xl text-fg leading-tight block">
              {name || <span className="text-fg-subtle">Untitled</span>}
            </span>
          }
        >
          {(h) => (
            <input
              {...h}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full font-display text-4xl md:text-5xl text-fg bg-surface rounded-lg border border-border px-3 py-1.5 -mx-3 outline-none focus:border-border-strong focus:ring-2 focus:ring-accent/20 transition-all"
            />
          )}
        </Editable>
      </div>

      <Section title="Status">
        <Editable
          display={
            <span className="inline-flex items-center gap-2 text-sm text-fg">
              {currentStatus && (
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: statusColor(currentStatus.color) }}
                />
              )}
              {status || <span className="text-fg-subtle">No status</span>}
            </span>
          }
        >
          {(h) => (
            <select
              {...h}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-border-strong focus:ring-2 focus:ring-accent/20 transition-all"
            >
              {statuses.map((s) => (
                <option key={s.status} value={s.status}>
                  {s.status}
                </option>
              ))}
            </select>
          )}
        </Editable>
      </Section>

      <Section title="Description">
        <Editable
          display={
            description ? (
              <span className="block text-sm font-mono leading-relaxed text-fg whitespace-pre-wrap">
                {description}
              </span>
            ) : (
              <span className="text-sm text-fg-subtle">Notes about this client…</span>
            )
          }
        >
          {(h) => (
            <textarea
              {...h}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm font-mono leading-relaxed outline-none focus:border-border-strong focus:ring-2 focus:ring-accent/20 transition-all resize-y"
            />
          )}
        </Editable>
      </Section>

      {fields.length > 0 && (
        <Section title="Fields">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
            {fields.map((f) => (
              <FieldInput
                key={f.id}
                field={f}
                value={fieldValues[f.id]}
                onChange={(v) =>
                  setFieldValues((prev) => ({ ...prev, [f.id]: v }))
                }
              />
            ))}
          </div>
        </Section>
      )}

      {/* Save bar */}
      <div className="fixed bottom-0 inset-x-0 z-20 border-t border-border-subtle bg-surface/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-3.5 flex items-center justify-between gap-4">
          <div className="text-xs text-fg-muted font-mono flex items-center gap-1.5 min-w-0">
            {error ? (
              <>
                <AlertCircle size={12} className="text-red-600 dark:text-red-400 shrink-0" />
                <span className="text-red-700 dark:text-red-400 truncate">{error}</span>
              </>
            ) : savedAt ? (
              <>
                <Check size={12} className="text-emerald-600 dark:text-emerald-400" />
                <span>Saved · {new Date(savedAt).toLocaleTimeString()}</span>
              </>
            ) : (
              <span className="text-fg-subtle">Click any field to edit · changes are not auto-saved.</span>
            )}
          </div>
          <button
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-fg text-bg text-sm font-medium px-5 py-2 hover:opacity-90 transition-all disabled:opacity-60"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* --- Editable wrapper: click to edit, blur to return --- */

type EditApi = { autoFocus: true; onBlur: (e: React.FocusEvent) => void };

function Editable({
  display,
  children,
  className = "",
}: {
  display: React.ReactNode;
  children: (api: EditApi) => React.ReactNode;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  function handleBlur(e: React.FocusEvent) {
    const next = e.relatedTarget as Node | null;
    if (next && wrapperRef.current?.contains(next)) return;
    setEditing(false);
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`block w-full text-left rounded-lg border border-transparent px-3 py-2 -mx-3 hover:border-border hover:bg-surface-sunken/50 focus:border-border-strong focus:bg-surface-sunken/50 transition-colors cursor-text outline-none ${className}`}
      >
        {display}
      </button>
    );
  }

  return (
    <div ref={wrapperRef} className={className}>
      {children({ autoFocus: true, onBlur: handleBlur })}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="text-[10px] uppercase tracking-[0.22em] text-fg-subtle font-semibold mb-3">
        {title}
      </h2>
      {children}
    </section>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: CuCustomField;
  value: any;
  onChange: (v: any) => void;
}) {
  const label = (
    <label className="block text-[10px] uppercase tracking-[0.18em] text-fg-muted mb-1.5 font-semibold">
      {field.name}
    </label>
  );

  const baseInput =
    "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-border-strong focus:ring-2 focus:ring-accent/20 transition-all";

  const display = renderDisplay(field, value);

  switch (field.type) {
    case "drop_down": {
      const opts = field.type_config?.options ?? [];
      return (
        <div>
          {label}
          <Editable display={display}>
            {(h) => (
              <select
                {...h}
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value || null)}
                className={baseInput}
              >
                <option value="">—</option>
                {opts.map((o: any) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            )}
          </Editable>
        </div>
      );
    }
    case "labels": {
      const opts = field.type_config?.options ?? [];
      const arr: string[] = Array.isArray(value) ? value : [];
      return (
        <div className="md:col-span-2">
          {label}
          <Editable display={display}>
            {(h) => (
              <div
                onBlur={h.onBlur}
                tabIndex={-1}
                className="flex flex-wrap gap-2"
              >
                {opts.map((o: any, idx: number) => {
                  const active = arr.includes(o.id);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      autoFocus={idx === 0}
                      onClick={() =>
                        onChange(
                          active ? arr.filter((x) => x !== o.id) : [...arr, o.id]
                        )
                      }
                      className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                        active
                          ? "bg-fg text-bg border-fg"
                          : "bg-surface text-fg-muted border-border hover:border-border-strong hover:text-fg"
                      }`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
            )}
          </Editable>
        </div>
      );
    }
    case "checkbox":
      return (
        <div>
          {label}
          <Editable display={display}>
            {(h) => (
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  {...h}
                  type="checkbox"
                  checked={!!value}
                  onChange={(e) => onChange(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span className="text-fg-muted">{value ? "Yes" : "No"}</span>
              </label>
            )}
          </Editable>
        </div>
      );
    case "number":
    case "currency":
      return (
        <div>
          {label}
          <Editable display={display}>
            {(h) => (
              <input
                {...h}
                type="number"
                value={value ?? ""}
                onChange={(e) =>
                  onChange(e.target.value === "" ? null : Number(e.target.value))
                }
                className={baseInput}
              />
            )}
          </Editable>
        </div>
      );
    case "date":
      return (
        <div>
          {label}
          <Editable display={display}>
            {(h) => (
              <input
                {...h}
                type="date"
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value || null)}
                className={baseInput}
              />
            )}
          </Editable>
        </div>
      );
    case "url":
      return (
        <div>
          {label}
          <Editable display={display}>
            {(h) => (
              <input
                {...h}
                type="url"
                placeholder="https://…"
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value)}
                className={baseInput}
              />
            )}
          </Editable>
        </div>
      );
    case "email":
      return (
        <div>
          {label}
          <Editable display={display}>
            {(h) => (
              <input
                {...h}
                type="email"
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value)}
                className={baseInput}
              />
            )}
          </Editable>
        </div>
      );
    case "phone":
      return (
        <div>
          {label}
          <Editable display={display}>
            {(h) => (
              <input
                {...h}
                type="tel"
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value)}
                className={baseInput}
              />
            )}
          </Editable>
        </div>
      );
    case "text":
    case "short_text":
    default:
      return (
        <div>
          {label}
          <Editable display={display}>
            {(h) => (
              <input
                {...h}
                type="text"
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value)}
                className={baseInput}
              />
            )}
          </Editable>
        </div>
      );
  }
}

function renderDisplay(field: CuCustomField, value: any): React.ReactNode {
  const empty = <span className="text-fg-subtle text-sm">—</span>;

  switch (field.type) {
    case "drop_down": {
      const opts = field.type_config?.options ?? [];
      const opt = opts.find((o: any) => o.id === value);
      if (!opt) return empty;
      return <span className="text-sm text-fg">{opt.name}</span>;
    }
    case "labels": {
      const opts = field.type_config?.options ?? [];
      const arr: string[] = Array.isArray(value) ? value : [];
      if (arr.length === 0) return empty;
      return (
        <div className="flex flex-wrap gap-1.5">
          {arr.map((id) => {
            const o = opts.find((x: any) => x.id === id);
            if (!o) return null;
            return (
              <span
                key={id}
                className="text-xs px-2 py-0.5 rounded-full bg-surface-sunken text-fg-muted border border-border-subtle"
              >
                {o.label}
              </span>
            );
          })}
        </div>
      );
    }
    case "checkbox":
      return (
        <span className="text-sm text-fg-muted">{value ? "Yes" : "No"}</span>
      );
    case "currency": {
      if (value === null || value === undefined || value === "") return empty;
      return (
        <span className="text-sm text-fg font-mono">
          ${Number(value).toLocaleString()}
        </span>
      );
    }
    case "number": {
      if (value === null || value === undefined || value === "") return empty;
      return (
        <span className="text-sm text-fg font-mono">
          {Number(value).toLocaleString()}
        </span>
      );
    }
    case "date": {
      if (!value) return empty;
      const d = new Date(value);
      if (isNaN(d.getTime())) return empty;
      return (
        <span className="text-sm text-fg font-mono">
          {d.toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </span>
      );
    }
    case "url": {
      if (!value) return empty;
      return (
        <span className="text-sm text-accent inline-flex items-center gap-1 break-all">
          {String(value).replace(/^https?:\/\//, "")}
          <ExternalLink size={11} className="shrink-0" />
        </span>
      );
    }
    case "email":
    case "phone":
    case "text":
    case "short_text":
    default: {
      if (value === null || value === undefined || value === "") return empty;
      return <span className="text-sm text-fg break-words">{String(value)}</span>;
    }
  }
}

function normalizeForInput(field: CuCustomField, raw: any): any {
  if (raw === null || raw === undefined) return field.type === "labels" ? [] : "";
  switch (field.type) {
    case "date": {
      const ms = typeof raw === "string" ? parseInt(raw, 10) : raw;
      if (!ms) return "";
      return new Date(ms).toISOString().slice(0, 10);
    }
    case "checkbox":
      return raw === true || raw === "true";
    case "labels":
      return Array.isArray(raw) ? raw : [raw];
    default:
      return raw;
  }
}

function denormalizeForApi(field: CuCustomField, val: any): any {
  if (val === undefined) return undefined;
  switch (field.type) {
    case "date":
      if (!val) return null;
      return new Date(val).getTime();
    case "checkbox":
      return !!val;
    case "labels":
      return Array.isArray(val) ? val : [];
    case "number":
    case "currency":
      return val === "" || val === null ? null : Number(val);
    default:
      return val === "" ? null : val;
  }
}
