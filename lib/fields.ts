import type { CuCustomField, CuTask } from "@/lib/clickup";

// Find a field's value on a task, by either field id or field name.
export function getFieldValue(task: CuTask, fieldIdOrName: string): any {
  const f = task.custom_fields.find(
    (cf) => cf.id === fieldIdOrName || cf.name === fieldIdOrName
  );
  return f?.value;
}

// Pretty-print any custom field value into a short string for the table cell.
export function formatFieldValue(field: CuCustomField, value: any): string {
  if (value === null || value === undefined || value === "") return "";

  switch (field.type) {
    case "drop_down": {
      const opts = field.type_config?.options ?? [];
      const opt = opts.find(
        (o: any) => o.id === value || o.orderindex === value
      );
      return opt?.name ?? String(value);
    }
    case "labels": {
      const opts = field.type_config?.options ?? [];
      const ids = Array.isArray(value) ? value : [value];
      return ids
        .map((id) => opts.find((o: any) => o.id === id)?.label ?? id)
        .join(", ");
    }
    case "checkbox":
      return value ? "✓" : "";
    case "date": {
      const ms = typeof value === "string" ? parseInt(value, 10) : value;
      if (!ms || Number.isNaN(ms)) return "";
      return new Date(ms).toISOString().slice(0, 10);
    }
    case "currency": {
      const n = typeof value === "string" ? parseFloat(value) : value;
      if (Number.isNaN(n)) return "";
      const currency = field.type_config?.currency ?? "USD";
      try {
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency,
          maximumFractionDigits: 0,
        }).format(n);
      } catch {
        return String(n);
      }
    }
    case "number":
      return String(value);
    case "users": {
      const arr = Array.isArray(value) ? value : [value];
      return arr.map((u: any) => u.username ?? u.email ?? "").join(", ");
    }
    case "url":
    case "email":
    case "phone":
    case "short_text":
    case "text":
    default:
      if (typeof value === "object") return JSON.stringify(value);
      return String(value);
  }
}

// Decide which custom fields are useful as table columns.
// Excludes long-text fields (would blow up rows) and rich content.
export function pickTableFieldIds(fields: CuCustomField[]): string[] {
  const allow = new Set([
    "short_text",
    "text",
    "url",
    "email",
    "phone",
    "drop_down",
    "labels",
    "checkbox",
    "number",
    "currency",
    "date",
  ]);
  return fields.filter((f) => allow.has(f.type)).map((f) => f.id);
}

export function statusColor(color?: string) {
  if (!color) return "#8a8a82";
  return color;
}
