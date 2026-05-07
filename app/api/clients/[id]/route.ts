import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getSession, isAuthed } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import {
  getTask,
  updateTaskName,
  updateTaskStatus,
  updateTaskDescription,
  setCustomField,
} from "@/lib/clickup";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const task = await getTask(params.id);
    return NextResponse.json({ task });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message ?? "not found" },
      { status: 404 }
    );
  }
}

// Body shape:
// {
//   name?: string,
//   status?: string,
//   description?: string,
//   custom_fields?: { id: string, value: any }[]
// }
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session.authed) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const actor = session.email || "shared-password";
  const via = session.via || "password";

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const changes: string[] = [];

  try {
    if (typeof body.name === "string" && body.name.length > 0) {
      await updateTaskName(params.id, body.name);
      changes.push("name");
    }
    if (typeof body.status === "string" && body.status.length > 0) {
      await updateTaskStatus(params.id, body.status);
      changes.push(`status=${body.status}`);
    }
    if (typeof body.description === "string") {
      await updateTaskDescription(params.id, body.description);
      changes.push("description");
    }
    if (Array.isArray(body.custom_fields)) {
      let cfCount = 0;
      for (const f of body.custom_fields) {
        if (!f?.id) continue;
        await setCustomField(params.id, f.id, f.value);
        cfCount++;
      }
      if (cfCount > 0) changes.push(`custom_fields=${cfCount}`);
    }

    await logAudit({
      actor,
      via,
      task_id: params.id,
      changes,
      ok: true,
    });

    revalidateTag("clients");
    const fresh = await getTask(params.id);
    return NextResponse.json({ task: fresh });
  } catch (err: any) {
    await logAudit({
      actor,
      via,
      task_id: params.id,
      changes,
      ok: false,
      error: err?.message ?? "unknown",
    });
    return NextResponse.json(
      { error: err.message ?? "update failed" },
      { status: 500 }
    );
  }
}
