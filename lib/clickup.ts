// Thin server-side wrapper over the ClickUp REST API.
// Token never leaves the server; the browser only talks to /api/clients/*.

const API_BASE = "https://api.clickup.com/api/v2";

function token() {
  const t = process.env.CLICKUP_TOKEN;
  if (!t) throw new Error("CLICKUP_TOKEN not set");
  return t;
}

function listId() {
  const id = process.env.CLICKUP_LIST_ID;
  if (!id) throw new Error("CLICKUP_LIST_ID not set");
  return id;
}

async function cu<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: token(),
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    // Live fetch with short cache so back-to-back requests don't hammer ClickUp.
    // Edits invalidate via revalidateTag below.
    next: { revalidate: 30, tags: ["clients"] },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ClickUp ${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
}

// ---------- Types ----------

export type CuStatus = {
  status: string;
  color: string;
  type?: string;
  orderindex?: number;
};

export type CuUser = {
  id: number;
  username: string;
  email?: string;
  color?: string;
  initials?: string;
  profilePicture?: string | null;
};

export type CuCustomField = {
  id: string;
  name: string;
  type: string; // "text" | "url" | "email" | "phone" | "drop_down" | "labels" | "checkbox" | "number" | "currency" | "date" | "users" | ...
  type_config?: any;
  value?: any;
};

export type CuTask = {
  id: string;
  custom_id?: string | null;
  name: string;
  text_content?: string | null;
  description?: string | null;
  status: CuStatus;
  date_created: string;
  date_updated: string;
  date_closed?: string | null;
  archived?: boolean;
  assignees: CuUser[];
  tags: { name: string; tag_fg?: string; tag_bg?: string }[];
  url: string;
  custom_fields: CuCustomField[];
};

export type CuTaskListResponse = {
  tasks: CuTask[];
  last_page: boolean;
};

// ---------- API calls ----------

export async function getListMeta() {
  return cu<{
    id: string;
    name: string;
    statuses?: CuStatus[];
  }>(`/list/${listId()}`);
}

export async function getListFields() {
  return cu<{ fields: CuCustomField[] }>(`/list/${listId()}/field`);
}

export async function getListTasks(opts?: {
  page?: number;
  includeClosed?: boolean;
}): Promise<CuTask[]> {
  // ClickUp paginates at 100 per page. We loop until last_page.
  const all: CuTask[] = [];
  let page = opts?.page ?? 0;
  const includeClosed = opts?.includeClosed ?? true;

  while (true) {
    const params = new URLSearchParams({
      archived: "false",
      include_closed: String(includeClosed),
      subtasks: "false",
      page: String(page),
    });
    const res = await cu<CuTaskListResponse>(
      `/list/${listId()}/task?${params}`
    );
    all.push(...res.tasks);
    if (res.last_page || res.tasks.length === 0) break;
    page += 1;
    if (page > 50) break; // hard safety
  }

  return all;
}

export async function getTask(taskId: string): Promise<CuTask> {
  return cu<CuTask>(`/task/${taskId}?include_subtasks=false`);
}

export async function updateTaskName(taskId: string, name: string) {
  return cu(`/task/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({ name }),
    cache: "no-store",
  });
}

export async function updateTaskStatus(taskId: string, status: string) {
  return cu(`/task/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
    cache: "no-store",
  });
}

export async function updateTaskDescription(taskId: string, description: string) {
  return cu(`/task/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({ description }),
    cache: "no-store",
  });
}

export async function setCustomField(
  taskId: string,
  fieldId: string,
  value: any
) {
  // ClickUp uses POST to set, DELETE to clear.
  if (value === null || value === "" || value === undefined) {
    return cu(`/task/${taskId}/field/${fieldId}`, {
      method: "DELETE",
      cache: "no-store",
    });
  }
  return cu(`/task/${taskId}/field/${fieldId}`, {
    method: "POST",
    body: JSON.stringify({ value }),
    cache: "no-store",
  });
}
